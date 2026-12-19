// Aurora Courier — shared constants for the island ring run.
export const VIEW = { width: 1280, height: 720, fov: 760 };
export const WORLD = {
  seaLevel: 0,
  runway: { x: 0, z: 0, length: 900, width: 64, heading: 0 },
  ringRadius: 58,
  ringCount: 8,
  terrainRange: 2600,
  terrainStep: 130,
};
export const PLANE = {
  stallSpeed: 34,       // knots-ish display units scaled in the sim
  cruiseSpeed: 118,
  maxSpeed: 188,
  ceiling: 2400,
  fuelSeconds: 420,
};
export const PALETTE = {
  ink: '#10233a', panel: 'rgba(8,24,42,.86)', panelLine: '#57c8e8',
  amber: '#ffc857', mint: '#62f2b6', coral: '#ff7a66', paper: '#fff7df',
};
export const MISSIONS = [
  { name: 'Dawn Mail Run', wind: 4, rings: 8, bonus: 1000 },
  { name: 'Crosswind Courier', wind: 11, rings: 8, bonus: 1400 },
  { name: 'Golden Hour Sprint', wind: 7, rings: 8, bonus: 1800 },
];
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const headingDeg = (yaw) => ((Math.round(yaw * 180 / Math.PI) % 360) + 360) % 360;
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
