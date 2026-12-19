// Heads-up display: compass ribbon, flight data, mission card, minimap, screens.
import { VIEW, PALETTE, clamp, headingDeg } from './config.js';
import { RINGS, ISLANDS, nearestIslandName } from './world.js';

function card(ctx, x, y, w, h) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = PALETTE.panel; ctx.fill();
  ctx.strokeStyle = 'rgba(87,200,232,.55)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, s, x, y, size = 15, colour = '#eaf6ff', align = 'left', bold = true) {
  ctx.fillStyle = colour; ctx.font = `${bold ? 'bold ' : ''}${size}px Verdana`;
  ctx.textAlign = align; ctx.fillText(s, x, y);
}

export function drawCompass(ctx, plane) {
  const cx = VIEW.width / 2, w = 430, hdg = headingDeg(plane.yaw);
  card(ctx, cx - w / 2, 14, w, 44);
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx - w / 2, 14, w, 44, 12); ctx.clip();
  for (let raw = Math.floor((hdg - 70) / 5) * 5; raw <= hdg + 70; raw += 5) {
    const d = raw - hdg;
    const x = cx + d * 3.05;
    const deg = ((raw % 360) + 360) % 360;
    const major = deg % 30 === 0;
    ctx.strokeStyle = major ? '#eaf6ff' : '#6f97b5'; ctx.lineWidth = major ? 2.4 : 1.2;
    ctx.beginPath(); ctx.moveTo(x, 46); ctx.lineTo(x, major ? 32 : 39); ctx.stroke();
    if (major) {
      const label = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[deg] ?? String(deg / 10).padStart(2, '0');
      text(ctx, label, x, 30, 13, deg === 0 ? '#ffc857' : '#eaf6ff', 'center');
    }
  }
  ctx.restore();
  ctx.fillStyle = '#ffc857';
  ctx.beginPath(); ctx.moveTo(cx - 8, 14); ctx.lineTo(cx + 8, 14); ctx.lineTo(cx, 26); ctx.closePath(); ctx.fill();
  text(ctx, `${String(hdg).padStart(3, '0')}°`, cx, 76, 15, '#ffc857', 'center');
}

export function drawFlightData(ctx, game) {
  const p = game.plane;
  const altFt = Math.max(0, Math.round((p.y - 42) * 3.1));
  card(ctx, 16, 14, 252, 128);
  text(ctx, '✈ AURORA COURIER', 30, 40, 16, '#ffc857');
  text(ctx, `ALT  ${altFt.toLocaleString('en-US')} ft`, 30, 66, 17);
  text(ctx, `SPD  ${Math.round(p.speed)} kt`, 30, 90, 17);
  text(ctx, `HDG  ${String(headingDeg(p.yaw)).padStart(3, '0')}° · ${nearestIslandName(p.x, p.z)}`, 30, 114, 13, '#a9cbe4');
  text(ctx, `VS ${Math.round(p.verticalSpeed * 9)} fpm · G ${p.gForce.toFixed(1)}`, 30, 134, 12, '#a9cbe4');
  // Fuel bar.
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(150, 52, 104, 9);
  ctx.fillStyle = p.fuel < 60 ? '#ff5147' : '#62f2b6';
  ctx.fillRect(150, 52, 104 * clamp(p.fuel / 420, 0, 1), 9);
  text(ctx, 'FUEL', 150, 48, 9, '#a9cbe4');
}

export function drawMissionCard(ctx, game) {
  const next = RINGS[game.nextRing];
  card(ctx, VIEW.width - 296, 14, 280, 128);
  text(ctx, game.mission.name.toUpperCase(), VIEW.width - 280, 40, 14, '#ffc857');
  text(ctx, `RINGS  ${game.ringsDone.filter(Boolean).length} / ${RINGS.length}`, VIEW.width - 280, 66, 17);
  text(ctx, `SCORE  ${game.score.toLocaleString('en-US')}`, VIEW.width - 280, 90, 17, '#62f2b6');
  if (next && game.state === 'flying') {
    const d = Math.round(Math.hypot(game.plane.x - next.x, game.plane.y - next.y, game.plane.z - next.z));
    text(ctx, `NEXT ▸ ${next.label} · ${d} m`, VIEW.width - 280, 114, 13, '#a9cbe4');
  } else if (game.state === 'flying') {
    text(ctx, 'ALL MAIL DELIVERED — LAND HOME', VIEW.width - 280, 114, 12, '#62f2b6');
  }
  const mins = Math.floor(game.elapsed / 60), secs = Math.floor(game.elapsed % 60);
  text(ctx, `TIME ${mins}:${String(secs).padStart(2, '0')} · WIND ${game.mission.wind} kt`, VIEW.width - 280, 134, 12, '#a9cbe4');
  // Ring pips.
  RINGS.forEach((_, i) => {
    ctx.fillStyle = game.ringsDone[i] ? '#62f2b6' : i === game.nextRing ? '#ffc857' : 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.arc(VIEW.width - 272 + i * 30, 156, 8, 0, 7); ctx.fill();
    text(ctx, String(i + 1), VIEW.width - 272 + i * 30, 160, 10, '#10233a', 'center');
  });
}

export function drawMinimap(ctx, game) {
  const x = 16, y = VIEW.height - 196, w = 196, h = 180;
  card(ctx, x, y, w, h);
  const map = (wx, wz) => [x + w / 2 + wx / 74, y + h / 2 - wz / 74];
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = '#17557f'; ctx.fillRect(x, y, w, h);
  for (const isle of ISLANDS) {
    const [ix, iy] = map(isle.x, isle.z);
    ctx.fillStyle = '#4d9e63'; ctx.beginPath();
    ctx.ellipse(ix, iy, isle.r / 74, isle.r / 74, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8fce7d'; ctx.beginPath();
    ctx.ellipse(ix, iy, isle.r / 130, isle.r / 130, 0, 0, 7); ctx.fill();
  }
  const [rx, ry] = map(0, 0);
  ctx.fillStyle = '#39424c'; ctx.fillRect(rx - 3, ry - 16, 6, 32);
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(rx - 0.8, ry - 16, 1.6, 32);
  RINGS.forEach((ring, i) => {
    const [px, py] = map(ring.x, ring.z);
    ctx.strokeStyle = game.ringsDone[i] ? '#62f2b6' : i === game.nextRing ? '#ffc857' : '#9fe8ff';
    ctx.lineWidth = i === game.nextRing ? 3 : 1.8;
    ctx.beginPath(); ctx.arc(px, py, i === game.nextRing ? 7 : 5, 0, 7); ctx.stroke();
  });
  // Course line through remaining rings.
  ctx.strokeStyle = 'rgba(255,200,87,.5)'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
  ctx.beginPath();
  const [sx, sy] = map(game.plane.x, game.plane.z); ctx.moveTo(sx, sy);
  for (let i = game.nextRing; i < RINGS.length; i++) { const [px, py] = map(RINGS[i].x, RINGS[i].z); ctx.lineTo(px, py); }
  ctx.lineTo(rx, ry); ctx.stroke(); ctx.setLineDash([]);
  // Plane arrow.
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(game.plane.yaw);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, 8); ctx.lineTo(0, 4); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  text(ctx, 'CHART · N ↑', x + 10, y + 18, 10, '#dff2ff');
}

export function drawBanner(ctx, game, time) {
  if (game.banner && time < game.bannerUntil) {
    const a = clamp((game.bannerUntil - time) / 0.5, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    card(ctx, VIEW.width / 2 - 270, 96, 540, 54);
    text(ctx, game.banner, VIEW.width / 2, 131, 21, '#ffc857', 'center');
    ctx.restore();
  }
  const p = game.plane;
  if (game.state === 'flying' && p.buffet > 0.4 && Math.sin(time * 10) > -0.2) {
    text(ctx, '⚠ STALL — NOSE DOWN, ADD POWER', VIEW.width / 2, 196, 22, '#ff5147', 'center');
  } else if (game.state === 'flying' && p.airborne && p.y < 130 && p.verticalSpeed < -40) {
    text(ctx, '⚠ TERRAIN — PULL UP', VIEW.width / 2, 196, 22, '#ffc857', 'center');
  }
}

export function drawMenu(ctx, game) {
  ctx.fillStyle = 'rgba(5,16,30,.42)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  card(ctx, 70, 92, 560, 500);
  text(ctx, 'AURORA COURIER', 104, 158, 44, '#ffc857');
  text(ctx, 'Island Ring Run · dawn mail over the archipelago', 106, 188, 16, '#dff2ff');
  const lines = [
    'Take off from Home Isle, thread all 8 glowing',
    'delivery rings over ridge, river and harbour,',
    'then bring the mail plane home and land gently.',
    '',
    '↑ ↓  pitch        ← →  bank & turn',
    'Shift / Ctrl  throttle      Q / E  rudder',
    'F flaps · G gear · C camera · Space brake',
    'Drag the mouse to steer · T air start · P pause',
    '',
    'Centre a ring for bonus points. Watch the stall',
    'buffet, the crosswind and your fuel gauge.',
  ];
  lines.forEach((line, i) => text(ctx, line, 106, 232 + i * 27, 16, i > 3 && i < 8 ? '#9fe8ff' : '#eaf6ff', 'left', i > 3 && i < 8));
  ctx.beginPath(); ctx.roundRect(106, 508, 330, 52, 12);
  ctx.fillStyle = '#c73e2e'; ctx.fill();
  text(ctx, '▶  PRESS ENTER TO FLY', 271, 542, 19, '#ffffff', 'center');
  if (game.best > 0) text(ctx, `Best score ${game.best.toLocaleString('en-US')}`, 470, 542, 15, '#62f2b6');
}

export function drawEndScreen(ctx, game) {
  ctx.fillStyle = 'rgba(5,16,30,.5)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  card(ctx, VIEW.width / 2 - 320, 150, 640, 380);
  const won = game.state === 'complete';
  text(ctx, won ? '📬 MAIL DELIVERED!' : '💥 ROUGH ARRIVAL', VIEW.width / 2, 224, 38, won ? '#62f2b6' : '#ff7a66', 'center');
  const rows = [
    ['Rings threaded', `${game.ringsDone.filter(Boolean).length} / ${RINGS.length}`],
    ['Ring points', game.ringPoints.toLocaleString('en-US')],
    ['Landing bonus', game.landingBonus.toLocaleString('en-US')],
    ['Time', `${Math.floor(game.elapsed / 60)}:${String(Math.floor(game.elapsed % 60)).padStart(2, '0')}`],
    ['FINAL SCORE', game.score.toLocaleString('en-US')],
  ];
  rows.forEach(([k, v], i) => {
    const last = i === rows.length - 1;
    text(ctx, k, VIEW.width / 2 - 240, 286 + i * 42, last ? 20 : 17, last ? '#ffc857' : '#a9cbe4');
    text(ctx, v, VIEW.width / 2 + 240, 286 + i * 42, last ? 24 : 17, last ? '#ffc857' : '#ffffff', 'right');
  });
  text(ctx, 'Press R to fly again · Enter for the next mission', VIEW.width / 2, 502, 16, '#9fe8ff', 'center');
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,16,30,.45)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, '⏸ PAUSED', VIEW.width / 2, 350, 42, '#ffffff', 'center');
  text(ctx, 'Press P to resume', VIEW.width / 2, 392, 17, '#a9cbe4', 'center');
}
