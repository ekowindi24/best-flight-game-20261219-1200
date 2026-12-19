// The archipelago: islands, a river valley, the home runway and the ring course.
import { WORLD, seededRandom, clamp } from './config.js';

// Each island is a smooth hill; overlapping hills make ridges and saddles.
export const ISLANDS = [
  { x: 0, z: 350, r: 1050, h: 120, name: 'Home Isle' },
  { x: -1500, z: 1900, r: 900, h: 330, name: 'Pine Peak' },
  { x: 900, z: 2600, r: 1150, h: 430, name: 'Aurora Ridge' },
  { x: 2300, z: 1400, r: 800, h: 260, name: 'Lantern Cay' },
  { x: -2600, z: 600, r: 950, h: 300, name: 'Westwatch' },
  { x: 1700, z: -900, r: 900, h: 240, name: 'Coral Shelf' },
  { x: -1200, z: -1500, r: 1100, h: 360, name: 'Mistral Mount' },
  { x: 300, z: 4300, r: 1300, h: 520, name: 'North Crown' },
  { x: -3400, z: 3300, r: 1000, h: 380, name: 'Far Lantern' },
  { x: 3600, z: 3300, r: 1050, h: 410, name: 'Ember Isle' },
];

export function terrainHeight(x, z) {
  let h = -26; // seabed
  for (const isle of ISLANDS) {
    const dx = x - isle.x, dz = z - isle.z;
    const d2 = (dx * dx + dz * dz) / (isle.r * isle.r);
    if (d2 < 4) h += isle.h * Math.exp(-d2 * 1.55);
  }
  // A winding river valley carves through Aurora Ridge toward the sea.
  const riverX = 900 + Math.sin(z * 0.0016) * 420;
  const riverD = Math.abs(x - riverX);
  if (z > 900 && z < 3900 && riverD < 260) h -= (1 - riverD / 260) * 95;
  // Gentle detail so slopes are not billiard-smooth.
  h += Math.sin(x * 0.004 + z * 0.0027) * 9 + Math.cos(z * 0.0051 - x * 0.0018) * 7;
  // Flatten the airfield plateau around the runway.
  const rw = WORLD.runway;
  const flat = clamp(1 - Math.max(Math.abs(x - rw.x) / 330, Math.abs(z - rw.z) / 720), 0, 1);
  if (flat > 0) h = h * (1 - flat) + 42 * flat;
  return h;
}

export const RUNWAY_Y = 42;

// The eight delivery rings: a tour out over the ridge and back to the runway.
export const RINGS = [
  { x: 0, y: 300, z: 1500, label: 'Harbour Gate' },
  { x: -950, y: 430, z: 2450, label: 'Pine Peak' },
  { x: 420, y: 560, z: 3350, label: 'River Bend' },
  { x: 1750, y: 480, z: 2750, label: 'Lantern Cay' },
  { x: 2350, y: 380, z: 1450, label: 'East Light' },
  { x: 1500, y: 330, z: 250, label: 'Coral Shelf' },
  { x: 650, y: 300, z: -750, label: 'South Turn' },
  { x: 0, y: 260, z: -1250, label: 'Final Approach' },
];

// Deterministic scenery: pines, houses, a lighthouse, harbour boats, clouds, birds.
export function buildScenery() {
  const rand = seededRandom(20261219);
  const trees = [], houses = [], boats = [], clouds = [], birds = [];
  for (let i = 0; i < 900; i++) {
    const isle = ISLANDS[Math.floor(rand() * ISLANDS.length)];
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * isle.r * 0.92;
    const x = isle.x + Math.cos(a) * r, z = isle.z + Math.sin(a) * r;
    const y = terrainHeight(x, z);
    if (y > 55 && y < 430 && Math.abs(x) > 180) trees.push({ x, y, z, s: 0.7 + rand() * 0.9, tone: rand() });
  }
  const village = [[-420, 620], [-350, 760], [430, 700], [520, 560], [-520, -120], [610, -260], [2050, 1180], [2180, 1320], [-1420, 1650]];
  for (const [x, z] of village) houses.push({ x, y: terrainHeight(x, z), z, hue: rand(), w: 34 + rand() * 26 });
  for (let i = 0; i < 14; i++) boats.push({ x: -700 + rand() * 1600, z: 1050 + rand() * 500, a: rand() * 6.28, s: 0.7 + rand() });
  for (let i = 0; i < 46; i++) clouds.push({ x: -5200 + rand() * 10400, y: 780 + rand() * 650, z: -3200 + rand() * 9000, s: 120 + rand() * 260, drift: 2 + rand() * 5 });
  for (let i = 0; i < 22; i++) birds.push({ x: -1800 + rand() * 3600, y: 360 + rand() * 320, z: rand() * 3600, phase: rand() * 6.28, r: 90 + rand() * 220 });
  return {
    trees, houses, boats, clouds, birds,
    lighthouse: { x: 2280, y: terrainHeight(2280, 1080), z: 1080 },
    tower: { x: 150, y: terrainHeight(150, -420), z: -420 },
  };
}

export function nearestIslandName(x, z) {
  let best = ISLANDS[0], bd = Infinity;
  for (const isle of ISLANDS) {
    const d = (x - isle.x) ** 2 + (z - isle.z) ** 2;
    if (d < bd) { bd = d; best = isle; }
  }
  return best.name;
}
