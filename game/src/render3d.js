// Chase-camera 3D renderer on plain canvas: sky, sea, terrain, runway, rings, scenery.
import { VIEW, WORLD, clamp, lerp } from './config.js';
import { terrainHeight, RINGS, RUNWAY_Y } from './world.js';

export function makeCamera(plane, mode, time) {
  const back = mode === 'cockpit' ? 6 : 150;
  const up = mode === 'cockpit' ? 9 : 52;
  const shake = plane.buffet * 5;
  return {
    x: plane.x - Math.sin(plane.yaw) * back,
    y: plane.y + up + Math.sin(time * 31) * shake * 0.2,
    z: plane.z - Math.cos(plane.yaw) * back,
    yaw: plane.yaw, pitch: plane.pitch * 0.72 - 0.045, roll: plane.roll * 0.55,
  };
}

// World point -> camera space -> screen. Returns null behind the camera.
export function project(cam, x, y, z) {
  let dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const cy = Math.cos(-cam.yaw), sy = Math.sin(-cam.yaw);
  let rx = dx * cy - dz * sy, rz = dx * sy + dz * cy;
  const cp = Math.cos(-cam.pitch), sp = Math.sin(-cam.pitch);
  let ry = dy * cp - rz * sp; rz = dy * sp + rz * cp;
  const cr = Math.cos(-cam.roll), sr = Math.sin(-cam.roll);
  const fx = rx * cr - ry * sr, fy = rx * sr + ry * cr;
  if (rz < 8) return null;
  const s = VIEW.fov / rz;
  return { x: VIEW.width / 2 + fx * s, y: VIEW.height / 2 - fy * s, z: rz, s };
}

function poly(ctx, pts, fill) {
  if (pts.some((p) => !p)) return;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

function terrainColour(h, slope, dist) {
  let rgb;
  if (h < 4) rgb = [38, 118, 150];            // shallow lagoon
  else if (h < 26) rgb = [232, 205, 140];     // sand
  else if (h < 150) rgb = [86, 168, 92];      // meadow
  else if (h < 300) rgb = [52, 128, 84];      // pine forest
  else if (h < 440) rgb = [112, 116, 108];    // rock
  else rgb = [238, 244, 248];                 // snowcap
  const shade = clamp(1 - slope * 0.32, 0.72, 1.05);
  const fog = clamp(dist / 3400, 0, 0.72);
  const c = rgb.map((v, i) => Math.round(lerp(v * shade, [168, 205, 228][i], fog)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function drawSkyAndSea(ctx, cam, time) {
  const horizon = VIEW.height / 2 + Math.tan(cam.pitch) * VIEW.fov * 0.9;
  const sky = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 60));
  sky.addColorStop(0, '#2d6fb8'); sky.addColorStop(0.55, '#7db9e2');
  sky.addColorStop(0.88, '#f6c98b'); sky.addColorStop(1, '#ffd9a0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Low golden-hour sun with a soft halo, fixed to the north-west.
  const sun = project(cam, cam.x - 5200, 1500, cam.z + 9000);
  if (sun) {
    const g = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
    g.addColorStop(0, 'rgba(255,244,200,.95)'); g.addColorStop(0.18, 'rgba(255,214,140,.75)');
    g.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = g; ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, 7); ctx.fill();
  }
  const sea = ctx.createLinearGradient(0, horizon, 0, VIEW.height);
  sea.addColorStop(0, '#5ea8c9'); sea.addColorStop(0.35, '#2e7fae'); sea.addColorStop(1, '#155e8c');
  ctx.fillStyle = sea;
  ctx.fillRect(0, Math.max(horizon, 0), VIEW.width, VIEW.height);
  // Sun glitter path on the water.
  ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 70; i++) {
    const yy = horizon + 14 + ((i * 53 + Math.floor(time * 22)) % Math.max(40, VIEW.height - horizon - 30));
    const spread = 30 + (yy - horizon) * 0.55;
    const xx = VIEW.width / 2 - 190 + Math.sin(i * 12.9898) * spread;
    ctx.fillRect(xx, yy, 14 + (i % 5) * 7, 2);
  }
  ctx.restore();
}

export function drawTerrain(ctx, cam) {
  const step = WORLD.terrainStep, range = WORLD.terrainRange;
  const cx = Math.round(cam.x / step) * step, cz = Math.round(cam.z / step) * step;
  const quads = [];
  for (let gx = -range; gx < range; gx += step) {
    for (let gz = -range; gz < range; gz += step) {
      const x = cx + gx, z = cz + gz;
      const dist = Math.hypot(x - cam.x, z - cam.z);
      if (dist > range + step) continue;
      const h00 = terrainHeight(x, z), h10 = terrainHeight(x + step, z);
      const h11 = terrainHeight(x + step, z + step), h01 = terrainHeight(x, z + step);
      if (Math.max(h00, h10, h11, h01) < -8) continue; // open sea already painted
      quads.push({ x, z, dist, h: (h00 + h10 + h11 + h01) / 4, slope: Math.abs(h10 - h00) / step + Math.abs(h01 - h00) / step, hs: [h00, h10, h11, h01] });
    }
  }
  quads.sort((a, b) => b.dist - a.dist);
  for (const q of quads) {
    const pts = [
      project(cam, q.x, q.hs[0], q.z), project(cam, q.x + step, q.hs[1], q.z),
      project(cam, q.x + step, q.hs[2], q.z + step), project(cam, q.x, q.hs[3], q.z + step),
    ];
    if (pts.every(Boolean)) poly(ctx, pts, terrainColour(q.h, q.slope, q.dist));
  }
}

export function drawRunway(ctx, cam, time) {
  const w = WORLD.runway.width / 2, L = WORLD.runway.length / 2, y = RUNWAY_Y + 1.2;
  poly(ctx, [project(cam, -w - 14, y, -L - 30), project(cam, w + 14, y, -L - 30), project(cam, w + 14, y, L + 30), project(cam, -w - 14, y, L + 30)], '#8a9299');
  poly(ctx, [project(cam, -w, y + 0.4, -L), project(cam, w, y + 0.4, -L), project(cam, w, y + 0.4, L), project(cam, -w, y + 0.4, L)], '#39424c');
  // Threshold bars, centreline dashes and edge lights.
  for (let i = -3; i <= 3; i++) {
    if (!i) continue;
    poly(ctx, [project(cam, i * 8 - 2.4, y + 0.8, -L + 8), project(cam, i * 8 + 2.4, y + 0.8, -L + 8), project(cam, i * 8 + 2.4, y + 0.8, -L + 58), project(cam, i * 8 - 2.4, y + 0.8, -L + 58)], '#f4f7f9');
    poly(ctx, [project(cam, i * 8 - 2.4, y + 0.8, L - 58), project(cam, i * 8 + 2.4, y + 0.8, L - 58), project(cam, i * 8 + 2.4, y + 0.8, L - 8), project(cam, i * 8 - 2.4, y + 0.8, L - 8)], '#f4f7f9');
  }
  for (let z = -L + 90; z < L - 60; z += 90) {
    poly(ctx, [project(cam, -2, y + 0.8, z), project(cam, 2, y + 0.8, z), project(cam, 2, y + 0.8, z + 42), project(cam, -2, y + 0.8, z + 42)], '#ffd94d');
  }
  for (let z = -L; z <= L; z += 75) {
    for (const sx of [-w - 8, w + 8]) {
      const p = project(cam, sx, y + 3, z);
      if (p && p.z < 2400) {
        ctx.fillStyle = Math.sin(time * 4 + z * 0.05) > 0 ? '#ffe27a' : '#c9a13b';
        ctx.beginPath(); ctx.arc(p.x, p.y, clamp(140 / p.z, 1.2, 5), 0, 7); ctx.fill();
      }
    }
  }
  // Windsack and the little terminal with a lit sign.
  const sock = project(cam, 86, y + 26, -330);
  if (sock) {
    ctx.strokeStyle = '#e8eef2'; ctx.lineWidth = Math.max(1, sock.s * 1.6);
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y + 26 * sock.s); ctx.lineTo(sock.x, sock.y); ctx.stroke();
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath(); ctx.moveTo(sock.x, sock.y); ctx.lineTo(sock.x + 34 * sock.s, sock.y + 5 * sock.s);
    ctx.lineTo(sock.x, sock.y + 11 * sock.s); ctx.closePath(); ctx.fill();
  }
}

export function drawRings(ctx, cam, nextRing, time, done) {
  RINGS.forEach((ring, i) => {
    if (i !== nextRing) return;
    const centre = project(cam, ring.x, ring.y, ring.z);
    if (!centre || centre.z > 5200) return;
    const isNext = i === nextRing, isDone = done[i];
    const pulse = isNext ? 1 + Math.sin(time * 4.5) * 0.045 : 1;
    const pts = [];
    for (let k = 0; k <= 36; k++) {
      const a = k / 36 * Math.PI * 2;
      pts.push(project(cam, ring.x + Math.cos(a) * WORLD.ringRadius * pulse, ring.y + Math.sin(a) * WORLD.ringRadius * pulse, ring.z));
    }
    if (pts.some((p) => !p)) return;
    ctx.beginPath(); pts.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.strokeStyle = isDone ? 'rgba(98,242,182,.55)' : isNext ? '#ffc857' : 'rgba(120,220,255,.75)';
    ctx.lineWidth = clamp(900 / centre.z, 2, 13); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1, ctx.lineWidth * 0.32); ctx.stroke();
    if (isNext && centre.z < 3600) {
      ctx.fillStyle = '#fff3cf'; ctx.font = `bold ${clamp(2600 / centre.z, 11, 22)}px Verdana`;
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1} · ${ring.label} · ${Math.round(centre.z)} m`, centre.x, centre.y - WORLD.ringRadius * centre.s - 12);
      // Guide chevrons bouncing toward the ring mouth.
      ctx.fillStyle = '#ffc857';
      const bob = Math.sin(time * 5) * 6;
      ctx.beginPath();
      ctx.moveTo(centre.x - 13, centre.y + bob - 4); ctx.lineTo(centre.x, centre.y + bob + 9); ctx.lineTo(centre.x + 13, centre.y + bob - 4);
      ctx.lineTo(centre.x, centre.y + bob + 2); ctx.closePath(); ctx.fill();
    }
  });
}

function billboard(ctx, cam, x, y, z, draw) {
  const p = project(cam, x, y, z);
  if (!p || p.z > 3400 || p.x < -160 || p.x > VIEW.width + 160 || p.y < -200 || p.y > VIEW.height + 120) return;
  draw(p);
}

export function drawScenery(ctx, cam, scenery, time) {
  const items = [];
  for (const t of scenery.trees) items.push({ d: Math.hypot(t.x - cam.x, t.z - cam.z), t, kind: 'tree' });
  for (const h of scenery.houses) items.push({ d: Math.hypot(h.x - cam.x, h.z - cam.z), t: h, kind: 'house' });
  items.sort((a, b) => b.d - a.d);
  for (const { t, kind, d } of items) {
    if (d > 3000) continue;
    billboard(ctx, cam, t.x, t.y, t.z, (p) => {
      const s = p.s;
      if (kind === 'tree') {
        const h = 34 * t.s * s, w = 13 * t.s * s;
        if (h < 2) return;
        ctx.fillStyle = '#6b4a2f'; ctx.fillRect(p.x - w * 0.12, p.y - h * 0.22, w * 0.24, h * 0.22);
        ctx.fillStyle = t.tone > 0.5 ? '#1f6b46' : '#2a7d4f';
        for (let layer = 0; layer < 3; layer++) {
          const ly = p.y - h * (0.18 + layer * 0.27), lw = w * (1 - layer * 0.24);
          ctx.beginPath(); ctx.moveTo(p.x - lw, ly); ctx.lineTo(p.x, ly - h * 0.42); ctx.lineTo(p.x + lw, ly); ctx.closePath(); ctx.fill();
        }
      } else {
        const w = t.w * s, h = 20 * s;
        if (w < 3) return;
        ctx.fillStyle = ['#f3e3c2', '#e8b4a0', '#bcd6e8', '#f6f0dc'][Math.floor(t.hue * 4)];
        ctx.fillRect(p.x - w / 2, p.y - h, w, h);
        ctx.fillStyle = '#a34a3a';
        ctx.beginPath(); ctx.moveTo(p.x - w * 0.62, p.y - h); ctx.lineTo(p.x, p.y - h - 13 * s); ctx.lineTo(p.x + w * 0.62, p.y - h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe9a3';
        ctx.fillRect(p.x - w * 0.3, p.y - h * 0.68, Math.max(1.4, w * 0.16), Math.max(1.4, h * 0.3));
        ctx.fillRect(p.x + w * 0.14, p.y - h * 0.68, Math.max(1.4, w * 0.16), Math.max(1.4, h * 0.3));
      }
    });
  }
  // Lighthouse with a sweeping beam, harbour boats, control tower.
  const lh = scenery.lighthouse;
  billboard(ctx, cam, lh.x, lh.y, lh.z, (p) => {
    const h = 120 * p.s, w = 17 * p.s;
    for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#e8eef2' : '#d94f3d'; ctx.fillRect(p.x - w / 2 + i * w * 0.05, p.y - h * (i + 1) / 4, w * (1 - i * 0.1), h / 4); }
    ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(p.x, p.y - h - 6 * p.s, Math.max(2, 7 * p.s), 0, 7); ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#fff2b0';
    const a = time * 0.7;
    ctx.beginPath(); ctx.moveTo(p.x, p.y - h); ctx.lineTo(p.x + Math.cos(a) * 330 * p.s, p.y - h + Math.sin(a) * 60 * p.s);
    ctx.lineTo(p.x + Math.cos(a) * 330 * p.s, p.y - h + Math.sin(a) * 60 * p.s + 44 * p.s); ctx.closePath(); ctx.fill(); ctx.restore();
  });
  for (const b of scenery.boats) billboard(ctx, cam, b.x, 2, b.z, (p) => {
    const w = 42 * b.s * p.s; if (w < 3) return;
    ctx.fillStyle = '#7a4a2f'; ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x + w / 2, p.y); ctx.lineTo(p.x + w * 0.32, p.y + w * 0.18); ctx.lineTo(p.x - w * 0.32, p.y + w * 0.18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath();
    ctx.moveTo(p.x, p.y - w * 0.85); ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + w * 0.42, p.y); ctx.closePath(); ctx.fill();
  });
  const tw = scenery.tower;
  billboard(ctx, cam, tw.x, tw.y, tw.z, (p) => {
    const h = 86 * p.s, w = 20 * p.s; if (w < 3) return;
    ctx.fillStyle = '#dfe7ec'; ctx.fillRect(p.x - w / 2, p.y - h, w, h);
    ctx.fillStyle = '#1d4e6b'; ctx.fillRect(p.x - w * 0.85, p.y - h - 16 * p.s, w * 1.7, 16 * p.s);
    ctx.fillStyle = '#9fe8ff'; ctx.fillRect(p.x - w * 0.7, p.y - h - 13 * p.s, w * 1.4, 8 * p.s);
  });
}

export function drawCloudsAndBirds(ctx, cam, scenery, time) {
  for (const c of scenery.clouds) {
    const x = c.x + ((time * c.drift) % 400);
    billboard(ctx, cam, x, c.y, c.z, (p) => {
      if (p.z > 7000) return;
      const w = c.s * p.s, h = w * 0.3;
      ctx.save(); ctx.globalAlpha = clamp(1.15 - p.z / 6500, 0.25, 0.92);
      ctx.fillStyle = '#ffffff';
      for (const [ox, oy, r] of [[-0.42, 0.08, 0.34], [-0.12, -0.12, 0.46], [0.24, -0.05, 0.4], [0.5, 0.1, 0.3]]) {
        ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * h, r * w, r * h * 1.5, 0, 0, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,205,160,.55)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + h * 0.32, w * 0.52, h * 0.3, 0, 0, 7); ctx.fill();
      ctx.restore();
    });
  }
  ctx.strokeStyle = 'rgba(20,40,60,.8)'; ctx.lineWidth = 2;
  for (const b of scenery.birds) {
    const x = b.x + Math.cos(time * 0.22 + b.phase) * b.r;
    const z = b.z + Math.sin(time * 0.22 + b.phase) * b.r;
    billboard(ctx, cam, x, b.y + Math.sin(time * 2 + b.phase) * 6, z, (p) => {
      const w = clamp(900 / p.z, 3, 16), flap = Math.sin(time * 9 + b.phase) * w * 0.45;
      ctx.beginPath();
      ctx.moveTo(p.x - w, p.y - flap); ctx.quadraticCurveTo(p.x - w * 0.4, p.y + 2, p.x, p.y);
      ctx.quadraticCurveTo(p.x + w * 0.4, p.y + 2, p.x + w, p.y - flap); ctx.stroke();
    });
  }
}
