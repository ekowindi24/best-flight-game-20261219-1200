// Aurora Courier — game loop, mission flow, scoring and screenshot presets.
import { VIEW, MISSIONS, headingDeg, clamp } from './config.js';
import { buildScenery, RINGS } from './world.js';
import { freshAircraft, airborneStart, stepAircraft, ringPassQuality } from './aircraft.js';
import { makeCamera, drawSkyAndSea, drawTerrain, drawRunway, drawRings, drawScenery, drawCloudsAndBirds } from './render3d.js';
import { drawPlaneChase, drawInstrumentPanel, drawCockpitFrame } from './aircraftView.js';
import { drawCompass, drawFlightData, drawMissionCard, drawMinimap, drawBanner, drawMenu, drawEndScreen, drawPaused } from './hud.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();
const scenery = buildScenery();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const game = {
  state: 'menu', plane: freshAircraft(), camera: 'chase',
  missionIndex: 0, mission: MISSIONS[0], nextRing: 0,
  ringsDone: RINGS.map(() => false), score: 0, ringPoints: 0, landingBonus: 0,
  elapsed: 0, banner: '', bannerUntil: 0, best: Number(localStorage.getItem('aurora-best') || 0),
  prevRingDist: Infinity, warnedAt: 0,
};

function banner(message, seconds = 2.6) {
  game.banner = message;
  game.bannerUntil = performance.now() / 1000 + seconds;
}

function startMission(airStart = false) {
  game.mission = MISSIONS[game.missionIndex % MISSIONS.length];
  game.plane = airStart ? airborneStart(0) : freshAircraft();
  game.nextRing = 0;
  game.ringsDone = RINGS.map(() => false);
  game.score = 0; game.ringPoints = 0; game.landingBonus = 0;
  game.elapsed = 0; game.prevRingDist = Infinity;
  game.state = 'flying';
  banner(airStart ? 'Air start — first ring ahead!' : 'Throttle up (Shift), rotate at 65 kt ↑', 3.4);
}

function finishRun(landedHome) {
  const rings = game.ringsDone.filter(Boolean).length;
  if (landedHome && rings === RINGS.length) {
    game.landingBonus = 600 + Math.round(clamp(game.plane.fuel, 0, 300));
    game.score += game.landingBonus + game.mission.bonus;
    game.state = 'complete';
    audio.fanfare();
  } else if (landedHome) {
    game.landingBonus = 250;
    game.score += game.landingBonus;
    game.state = 'complete';
    banner('Landed home — but mail is still aboard!', 4);
  } else {
    game.state = 'crashed';
    audio.thump();
  }
  if (game.score > game.best) {
    game.best = game.score;
    localStorage.setItem('aurora-best', String(game.best));
  }
}

function checkRing() {
  const ring = RINGS[game.nextRing];
  if (!ring || !game.plane.airborne) return;
  const { dist, centred } = ringPassQuality(game.plane, ring);
  if (dist < 58) {
    const points = 300 + Math.round(centred * 700);
    game.ringsDone[game.nextRing] = true;
    game.ringPoints += points;
    game.score += points;
    game.nextRing += 1;
    game.prevRingDist = Infinity;
    audio.ring();
    banner(game.nextRing >= RINGS.length
      ? `✉ ${ring.label} +${points} — all mail delivered, land home!`
      : `✉ ${ring.label} +${points}${centred > 0.72 ? ' · dead centre!' : ''}`);
  } else {
    game.prevRingDist = dist;
  }
}

function update(dt, now) {
  const events = input.poll();
  if (events.mute) banner(audio.toggleMute() ? 'Sound off' : 'Sound on', 1.4);
  if (events.camera && game.state === 'flying') {
    game.camera = game.camera === 'chase' ? 'cockpit' : 'chase';
    banner(game.camera === 'cockpit' ? 'Cockpit view' : 'Chase view', 1.4);
  }
  if (game.state === 'menu' && (events.start || events.airStart)) startMission(events.airStart);
  else if ((game.state === 'complete' || game.state === 'crashed') && events.reset) startMission(false);
  else if ((game.state === 'complete' || game.state === 'crashed') && events.start) {
    game.missionIndex += 1; startMission(false);
  } else if (game.state === 'flying' && events.reset) startMission(false);
  else if (game.state === 'flying' && events.airStart) startMission(true);
  if (events.pause && (game.state === 'flying' || game.state === 'paused')) {
    game.state = game.state === 'paused' ? 'flying' : 'paused';
  }
  if (game.state !== 'flying') { audio.update(0, 0, false); return; }

  game.elapsed += dt;
  const wind = game.mission.wind * Math.sin(now * 0.13) * 0.55;
  const event = stepAircraft(game.plane, input.state, dt, wind);
  if (event === 'takeoff') banner('Airborne! Gear up (G), first ring: Harbour Gate');
  if (event === 'landed') finishRun(true);
  if (event === 'crash') finishRun(false);
  if (event === 'stall' && now - game.warnedAt > 1.6) { game.warnedAt = now; audio.warn(); }
  checkRing();
  audio.update(game.plane.throttle, game.plane.speed, true);
}

function draw(now) {
  const plane = game.plane;
  const cam = makeCamera(plane, game.camera, now);
  drawSkyAndSea(ctx, cam, now);
  drawTerrain(ctx, cam);
  drawRunway(ctx, cam, now);
  drawScenery(ctx, cam, scenery, now);
  drawRings(ctx, cam, game.nextRing, now, game.ringsDone);
  drawCloudsAndBirds(ctx, cam, scenery, now);
  if (game.camera === 'cockpit' && game.state !== 'menu') drawCockpitFrame(ctx, plane, now);
  else drawPlaneChase(ctx, plane, now);
  drawCompass(ctx, plane);
  drawFlightData(ctx, game);
  drawMissionCard(ctx, game);
  drawMinimap(ctx, game);
  drawInstrumentPanel(ctx, plane, headingDeg(plane.yaw), Math.max(0, Math.round((plane.y - 42) * 3.1)));
  drawBanner(ctx, game, now);
  if (game.state === 'menu') drawMenu(ctx, game);
  if (game.state === 'complete' || game.state === 'crashed') drawEndScreen(ctx, game);
  if (game.state === 'paused') drawPaused(ctx);
}

// Screenshot presets: real game states, posed deterministically for the dossier.
function applyShotPreset(name) {
  if (name === 'cover') {
    game.plane = airborneStart(0); Object.assign(game.plane, { x: 0, y: 302, z: 1170, yaw: 0, pitch: 0.02 }); game.state = 'flying'; game.elapsed = 74;
    game.score = 0; banner('✉ Harbour Gate ahead — thread the ring!', 999);
  } else if (name === 'ridge') {
    game.plane = airborneStart(1); Object.assign(game.plane, { x: -140, y: 540, z: 2520, yaw: 0.6, pitch: 0.02 }); game.plane.roll = 0.38; game.state = 'flying';
    game.nextRing = 2; game.ringsDone = [true, true, false, false, false, false, false, false];
    game.score = 1840; game.ringPoints = 1840; game.elapsed = 196;
    banner('✉ Pine Peak +920 · dead centre!', 999);
  } else if (name === 'cockpit') {
    game.plane = airborneStart(0); Object.assign(game.plane, { x: 0, y: 304, z: 1160, yaw: 0, pitch: 0.01 });
    game.state = 'flying'; game.camera = 'cockpit'; game.elapsed = 92; game.score = 640;
    banner('Cockpit view — instruments lit, ring on the nose', 999);
  } else if (name === 'landing') {
    game.plane = airborneStart(2); Object.assign(game.plane, { x: 110, y: 132, z: -1020, yaw: -0.07, pitch: -0.05, speed: 94, flaps: 1 }); game.state = 'flying';
    game.nextRing = 8; game.ringsDone = RINGS.map(() => true);
    game.score = 6920; game.ringPoints = 6320; game.elapsed = 341;
    banner('✉ All mail delivered — final approach, gear down', 999);
  }
}
if (shot) applyShotPreset(shot);

canvas.addEventListener('pointerdown', () => audio.ensure());
addEventListener('keydown', () => audio.ensure(), { once: true });

let last = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (!shot) update(dt, now);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
void VIEW;
