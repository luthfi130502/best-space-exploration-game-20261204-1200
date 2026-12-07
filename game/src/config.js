// Starlight Charter — every tuning number, colour and world fact in one place.
// The playfield is a fixed 1280x720 logical area; the camera follows the ship
// through a star system about 2200 units across, so no rule here depends on
// the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The mission clock: survey all eight worlds and dock before it runs out. */
export const MISSION_TIME = 300;

export const STAR = { x: 0, y: 0, radius: 46 };

export const SHIP = {
  radius: 13,
  thrust: 300,
  maxSpeed: 330,
  drag: 0.30,
  fuelMax: 100,
  fuelBurn: 4.5,
  hullMax: 100,
  invulnerable: 1.0,
};

export const SCAN = {
  range: 120,
  time: 1.2,
  surveyCredits: 40,
};

export const HARVEST = {
  rate: 14,
  cargoMax: 60,
  price: 6,
};

export const DOCK = {
  range: 72,
  maxSpeed: 95,
  refuelRate: 45,
};

/** The eight worlds of the Verdan Reach, in orbit order around Halcyon. */
export const PLANETS = [
  { name: 'Cinder', orbit: 205, size: 17, speed: 0.052, color: '#c96a3b', resource: 'Titanium', yield: 22, ring: false },
  { name: 'Vess', orbit: 300, size: 22, speed: 0.043, color: '#7fb069', resource: 'Bio Spores', yield: 22, ring: false },
  { name: 'Tarn', orbit: 392, size: 15, speed: 0.037, color: '#8ecae6', resource: 'Water Ice', yield: 22, ring: true },
  { name: 'Kestrel', orbit: 486, size: 26, speed: 0.031, color: '#b388eb', resource: 'Xenocrystal', yield: 22, ring: false },
  { name: 'Morrow', orbit: 585, size: 19, speed: 0.027, color: '#e07a5f', resource: 'Titanium', yield: 22, ring: false },
  { name: 'Ilyra', orbit: 688, size: 30, speed: 0.023, color: '#48cae4', resource: 'Helium-3', yield: 22, ring: true },
  { name: 'Sable', orbit: 795, size: 16, speed: 0.020, color: '#adb5bd', resource: 'Water Ice', yield: 22, ring: false },
  { name: 'Ostro', orbit: 905, size: 24, speed: 0.017, color: '#f4a261', resource: 'Xenocrystal', yield: 22, ring: false },
];

export const STATION = { name: 'Meridian Gate', x: 0, y: -1090, radius: 26 };
export const PULSAR = { name: 'Pulsar Vey', x: 760, y: 640, radius: 20, period: 6, ringSpeed: 150, ringReach: 470, damage: 12 };
export const DERELICT = { name: 'SS Vagabond', x: -830, y: -430, radius: 18, bonus: 75 };

export const ASTEROIDS = { inner: 520, outer: 650, count: 26, minSize: 9, maxSize: 20, damage: 16 };

export const PALETTE = {
  backdrop: '#05070f',
  deep: '#0a0e1e',
  star: '#ffb347',
  starCore: '#fff3c4',
  orbit: '#26314d',
  ship: '#e8f1ff',
  shipTrim: '#4fc3f7',
  flame: '#ffb347',
  station: '#ffd166',
  pulsar: '#e07aef',
  derelict: '#9aa5b1',
  asteroid: '#6c757d',
  panel: '#10182b',
  panelEdge: '#2b3a55',
  text: '#eef1f5',
  muted: '#93a1b8',
  good: '#7ee081',
  warn: '#ffb347',
  bad: '#e5534b',
  credit: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best expedition credits are kept between visits (this browser only). */
export const BEST_KEY = 'starlight-charter.best';
