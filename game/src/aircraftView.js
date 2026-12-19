// The courier plane in frame: chase view with lit panel, or full cockpit view.
import { VIEW, clamp } from './config.js';

function rounded(ctx, x, y, w, h, r, fill) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
}

export function drawPlaneChase(ctx, plane, time) {
  const cx = VIEW.width / 2 + Math.sin(plane.roll) * 26;
  const cy = 458 - plane.pitch * 130 + Math.sin(time * 7) * 1.6;
  const bank = plane.roll * 0.85;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(bank);
  // Tailplane and fin behind the fuselage.
  ctx.fillStyle = '#c73e2e';
  ctx.beginPath(); ctx.moveTo(-92, 34); ctx.lineTo(-30, 18); ctx.lineTo(30, 18); ctx.lineTo(92, 34);
  ctx.lineTo(84, 48); ctx.lineTo(-84, 48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4573d';
  ctx.beginPath(); ctx.moveTo(-7, 22); ctx.lineTo(0, -44); ctx.lineTo(16, -38); ctx.lineTo(13, 22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.font = 'bold 17px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('AC', 4, -12);
  // Main wing with ailerons, flaps and navigation lights.
  const flapDrop = plane.flaps * 9;
  const wing = ctx.createLinearGradient(-330, 0, 330, 0);
  wing.addColorStop(0, '#d94f3d'); wing.addColorStop(0.5, '#f2e7cf'); wing.addColorStop(1, '#d94f3d');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(-332, 26); ctx.lineTo(-58, -6); ctx.lineTo(58, -6); ctx.lineTo(332, 26);
  ctx.lineTo(322, 44 + flapDrop); ctx.lineTo(70, 22 + flapDrop); ctx.lineTo(-70, 22 + flapDrop);
  ctx.lineTo(-322, 44 + flapDrop); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,40,30,.45)'; ctx.lineWidth = 2;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 120, 2); ctx.lineTo(sx * 116, 30 + flapDrop); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 235, 13); ctx.lineTo(sx * 230, 38 + flapDrop); ctx.stroke();
  }
  const blink = Math.sin(time * 6) > 0.55;
  ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(-330, 34, blink ? 7 : 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#2ee66b'; ctx.beginPath(); ctx.arc(330, 34, blink ? 7 : 4.5, 0, 7); ctx.fill();
  // Landing gear struts and wheels when down.
  if (plane.gearDown) {
    ctx.strokeStyle = '#33404c'; ctx.lineWidth = 6;
    for (const sx of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(sx * 58, 30); ctx.lineTo(sx * 74, 78); ctx.stroke();
      ctx.fillStyle = '#1c242c'; ctx.beginPath(); ctx.ellipse(sx * 76, 88, 13, 17, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#cfd8de'; ctx.beginPath(); ctx.arc(sx * 76, 88, 5.5, 0, 7); ctx.fill();
    }
  }
  // Fuselage, canopy with pilot silhouette, mail satchel stripe.
  const body = ctx.createLinearGradient(0, -70, 0, 60);
  body.addColorStop(0, '#fdf6e3'); body.addColorStop(0.55, '#f0dfba'); body.addColorStop(1, '#cbb27f');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 2, 54, 74, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#c73e2e'; ctx.fillRect(-54, 26, 108, 13);
  ctx.fillStyle = '#fff3cf'; ctx.font = 'bold 13px Verdana';
  ctx.fillText('✉', -38, 37); ctx.fillText('✉', 38, 37);
  const glass = ctx.createLinearGradient(0, -66, 0, -8);
  glass.addColorStop(0, '#bfe9ff'); glass.addColorStop(1, '#2e6f9e');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -34, 34, 36, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(24,42,60,.85)';
  ctx.beginPath(); ctx.arc(0, -40, 13, 0, 7); ctx.fill();          // pilot head
  ctx.beginPath(); ctx.ellipse(0, -18, 19, 13, 0, 0, 7); ctx.fill(); // shoulders
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-14, -54, 28, 7);          // cap brim
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-8, -40, 24, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  // Tail feathers nearest the chase camera, drawn over the rear fuselage.
  ctx.fillStyle = '#c73e2e';
  ctx.beginPath(); ctx.moveTo(-104, 66); ctx.lineTo(-24, 48); ctx.lineTo(24, 48); ctx.lineTo(104, 66);
  ctx.lineTo(96, 82); ctx.lineTo(-96, 82); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4573d';
  ctx.beginPath(); ctx.moveTo(-6, 84); ctx.lineTo(2, 30); ctx.lineTo(20, 38); ctx.lineTo(14, 84); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3cf'; ctx.font = 'bold 14px Verdana'; ctx.fillText('AC', 7, 62);
  // Propeller blur disc ahead of the nose.
  ctx.save(); ctx.globalAlpha = 0.16 + plane.throttle * 0.2;
  ctx.fillStyle = '#eaf6ff'; ctx.beginPath(); ctx.ellipse(0, -74, 88, 15, 0, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function gauge(ctx, x, y, r, label, frac, text, colour) {
  ctx.fillStyle = '#0d1c2c'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#57c8e8'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.strokeStyle = i % 5 ? '#7fa8c4' : '#eaf6ff'; ctx.lineWidth = i % 5 ? 1 : 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = colour; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9)); ctx.stroke();
  ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#a9cbe4'; ctx.font = 'bold 9px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.52);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Verdana';
  ctx.fillText(text, x, y + r * 0.78);
}

export function drawInstrumentPanel(ctx, plane, heading, altitudeFt) {
  const y = VIEW.height - 132;
  const panel = ctx.createLinearGradient(0, y, 0, VIEW.height);
  panel.addColorStop(0, 'rgba(16,36,56,.94)'); panel.addColorStop(1, 'rgba(6,16,28,.97)');
  rounded(ctx, 238, y, 804, 126, 18, panel);
  ctx.strokeStyle = '#2b5a83'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(238, y, 804, 126, 18); ctx.stroke();
  // Artificial horizon in the middle.
  const hx = 640, hy = y + 58, hr = 44;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-plane.roll);
  const pitchPx = clamp(plane.pitch, -0.6, 0.6) * 58;
  ctx.fillStyle = '#3f8fd2'; ctx.fillRect(-hr, -hr, hr * 2, hr + pitchPx);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-hr, pitchPx, hr * 2, hr);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-hr, pitchPx - 1.4, hr * 2, 2.8);
  ctx.restore();
  ctx.strokeStyle = '#57c8e8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(hx - 30, hy); ctx.lineTo(hx - 10, hy); ctx.lineTo(hx, hy + 7);
  ctx.lineTo(hx + 10, hy); ctx.lineTo(hx + 30, hy); ctx.stroke();
  ctx.fillStyle = '#a9cbe4'; ctx.font = 'bold 9px Verdana'; ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', hx, hy + hr + 13);
  gauge(ctx, 330, y + 58, 44, 'AIRSPEED KT', plane.speed / 200, String(Math.round(plane.speed)), '#62f2b6');
  gauge(ctx, 452, y + 58, 44, 'ALTITUDE FT', altitudeFt / 6000, altitudeFt.toLocaleString('en-US'), '#57c8e8');
  gauge(ctx, 828, y + 58, 44, 'HEADING', heading / 360, `${String(heading).padStart(3, '0')}°`, '#ffc857');
  gauge(ctx, 950, y + 58, 44, 'VERT FT/MIN', 0.5 + plane.verticalSpeed / 2600, String(Math.round(plane.verticalSpeed * 9)), '#ff9d7a');
  // Throttle lever and warning lamps.
  rounded(ctx, 560, y + 16, 18, 92, 8, '#0d1c2c');
  const leverY = y + 16 + (1 - plane.throttle) * 78;
  rounded(ctx, 552, leverY, 34, 15, 7, '#c73e2e');
  ctx.fillStyle = '#a9cbe4'; ctx.font = 'bold 9px Verdana'; ctx.fillText('THR', 569, y + 122);
  const lamps = [
    ['GEAR', plane.gearDown, '#62f2b6'], ['FLAP', plane.flaps > 0, '#57c8e8'],
    ['STALL', plane.buffet > 0.4, '#ff5147'], ['FUEL', plane.fuel < 60, '#ffc857'],
  ];
  lamps.forEach(([label, on, colour], i) => {
    const lx = 700 + i * 0; // lamps stack beside the horizon, offset below
    const ly = y + 14 + i * 24;
    ctx.fillStyle = on ? colour : 'rgba(90,120,145,.35)';
    ctx.beginPath(); ctx.arc(714, ly + 5, 6, 0, 7); ctx.fill();
    ctx.fillStyle = on ? '#ffffff' : '#7fa8c4'; ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'left';
    ctx.fillText(label, 726, ly + 9);
    void lx;
  });
}

export function drawCockpitFrame(ctx, plane, time) {
  // Windscreen pillars, glareshield, nose and spinning prop arc.
  ctx.fillStyle = 'rgba(10,22,36,.92)';
  ctx.beginPath(); ctx.moveTo(0, 720); ctx.lineTo(0, 300); ctx.lineTo(120, 720); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(1280, 720); ctx.lineTo(1280, 300); ctx.lineTo(1160, 720); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, 1280, 34);
  const nose = ctx.createLinearGradient(0, 560, 0, 720);
  nose.addColorStop(0, '#c73e2e'); nose.addColorStop(1, '#7e2418');
  ctx.fillStyle = nose;
  ctx.beginPath(); ctx.moveTo(470, 720); ctx.quadraticCurveTo(640, 420, 810, 720); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.globalAlpha = 0.13 + plane.throttle * 0.16;
  ctx.strokeStyle = '#eaf6ff'; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.arc(640, 612, 205, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.restore();
  void time;
}
