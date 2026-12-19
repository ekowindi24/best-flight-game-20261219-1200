// Flight model: throttle, pitch, roll, rudder, flaps, gear, stall and landing.
import { PLANE, clamp, lerp, wrapAngle } from './config.js';
import { terrainHeight, RUNWAY_Y } from './world.js';

export function freshAircraft() {
  return {
    x: 0, y: RUNWAY_Y + 4, z: -380, yaw: 0, pitch: 0, roll: 0,
    speed: 0, throttle: 0, verticalSpeed: 0, gearDown: true, flaps: 0,
    fuel: PLANE.fuelSeconds, airborne: false, crashed: false, landed: false,
    gForce: 1, buffet: 0,
  };
}

// A flying start used by the screenshot presets and the "air start" practice key.
export function airborneStart(ringIndex = 0) {
  const a = freshAircraft();
  const starts = [
    { x: -60, y: 330, z: 760, yaw: 0.06 },
    { x: -620, y: 470, z: 1980, yaw: -0.5 },
    { x: 120, y: 210, z: -2050, yaw: 0.02 },
  ];
  Object.assign(a, starts[ringIndex % starts.length]);
  a.speed = 126; a.throttle = 0.72; a.airborne = true; a.gearDown = ringIndex === 2;
  a.pitch = ringIndex === 2 ? -0.06 : 0.05;
  return a;
}

export function stepAircraft(a, input, dt, wind) {
  if (a.crashed || a.landed) { a.speed = Math.max(0, a.speed - 60 * dt); return 'idle'; }
  const authority = clamp(a.speed / 90, 0.25, 1.25);
  a.throttle = clamp(a.throttle + input.throttle * dt * 0.55, 0, 1);
  if (input.flapsToggle) a.flaps = a.flaps ? 0 : 1;
  if (input.gearToggle && a.airborne) a.gearDown = !a.gearDown;

  const targetRoll = input.roll * 1.05;
  a.roll = lerp(a.roll, targetRoll, 1 - Math.exp(-dt * 3.2));
  a.pitch = clamp(a.pitch + input.pitch * dt * 0.62 * authority, -0.62, 0.58);
  if (!input.pitch) a.pitch = lerp(a.pitch, a.airborne ? 0.015 : 0, 1 - Math.exp(-dt * 0.7));
  a.yaw = wrapAngle(a.yaw + (Math.sin(a.roll) * 0.52 * authority + input.rudder * 0.28) * dt);

  const drag = 0.16 + a.flaps * 0.10 + (a.gearDown ? 0.045 : 0) + Math.abs(a.roll) * 0.05;
  const thrust = a.throttle * 62;
  const gravityAlongPath = -Math.sin(a.pitch) * 46;
  a.speed = clamp(a.speed + (thrust - drag * a.speed + gravityAlongPath) * dt, 0, PLANE.maxSpeed + 40);
  if (input.brake && !a.airborne) a.speed = Math.max(0, a.speed - 55 * dt);

  const stallSpeed = PLANE.stallSpeed - a.flaps * 7;
  a.buffet = a.airborne && a.speed < stallSpeed + 14 ? clamp((stallSpeed + 14 - a.speed) / 14, 0, 1) : 0;
  const lift = clamp((a.speed - stallSpeed * 0.55) / 55, 0, 1.25);
  const climb = Math.sin(a.pitch) * a.speed * 0.92 * lift - (a.buffet > 0.6 ? 26 * a.buffet : 0);
  a.verticalSpeed = a.airborne ? climb : 0;
  a.gForce = 1 + Math.abs(Math.sin(a.roll)) * 0.9 + Math.max(0, input.pitch) * 0.35;

  const groundY = terrainHeight(a.x, a.z);
  const headingX = Math.sin(a.yaw), headingZ = Math.cos(a.yaw);
  a.x += (headingX * a.speed * 0.86 + wind) * dt;
  a.z += headingZ * a.speed * 0.86 * dt;
  a.y += a.verticalSpeed * dt;
  a.fuel = Math.max(0, a.fuel - dt * (0.35 + a.throttle * 0.9));
  if (a.fuel <= 0) a.throttle = 0;

  if (!a.airborne) {
    a.y = groundY + 4;
    if (a.speed > 62 && a.pitch > 0.05) { a.airborne = true; return 'takeoff'; }
    if (Math.abs(a.x) > 150 && a.speed > 55) { a.crashed = true; return 'crash'; }
    return 'roll';
  }
  if (a.y > PLANE.ceiling) { a.y = PLANE.ceiling; a.pitch = Math.min(a.pitch, 0); }
  if (a.y <= groundY + 5) {
    const onRunway = Math.abs(a.x) < 42 && a.z > -470 && a.z < 470;
    const gentle = a.verticalSpeed > -95 && Math.abs(a.roll) < 0.28 && a.speed < 132;
    a.y = groundY + 4;
    if (onRunway && a.gearDown && gentle) { a.landed = true; a.airborne = false; return 'landed'; }
    a.crashed = true; return 'crash';
  }
  return a.buffet > 0.55 ? 'stall' : 'fly';
}

export function ringPassQuality(a, ring) {
  const dx = a.x - ring.x, dy = a.y - ring.y, dz = a.z - ring.z;
  const dist = Math.hypot(dx, dy, dz);
  return { dist, centred: clamp(1 - dist / 58, 0, 1) };
}
