// Tuning and data tables: canvas dimensions, world bodies, resources, and gameplay constants.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const TAU = Math.PI * 2;
export const FIXED_STEP = 1 / 60;
export const SYSTEM_RADIUS = 1500;
export const STAR = { x: 0, y: 0, radius: 62, mass: 112000, color: "#ff9e56" };
export const COLORS = {
  space: "#09091c",
  panel: "rgba(12, 14, 37, .88)",
  line: "rgba(125, 196, 218, .25)",
  text: "#e5f4ff",
  muted: "#8797b5",
  teal: "#54efd8",
  amber: "#ffbd68",
  red: "#ff647c",
  violet: "#b59aff",
  helium: "#63d9ff",
  crystal: "#d0a6ff",
  spore: "#91e58f",
};

export const SITES = [
  {
    id: "veyl", name: "Veyl", kind: "ringed world", x: 390, y: -120, radius: 31,
    mass: 10500, color: "#40dbc8", ring: "#b1fff0", signature: "#49e7d4",
    wave: "rings", tone: 510, resource: "helium", amount: 8,
  },
  {
    id: "ostram", name: "Ostram", kind: "crimson desert world", x: 730, y: 350, radius: 28,
    mass: 8500, color: "#ee536c", ring: "#ff9a8b", signature: "#ff667a",
    wave: "dashes", tone: 340, resource: "crystal", amount: 12,
  },
  {
    id: "kethra", name: "Kethra", kind: "ice world", x: -610, y: -330, radius: 24,
    mass: 7400, color: "#8bdfff", ring: "#d2f8ff", signature: "#8cdcff",
    wave: "dots", tone: 680, resource: "spore", amount: 10,
  },
  {
    id: "nym", name: "Nym-9", kind: "amber gas giant", x: -1080, y: 520, radius: 49,
    mass: 18500, color: "#f4b24f", ring: "#ffe0a2", signature: "#ffc46b",
    wave: "arcs", tone: 270, resource: "helium", amount: 18,
  },
  {
    id: "beacon", name: "The Hushed Beacon", kind: "derelict station", x: 180, y: 1370, radius: 23,
    mass: 4300, color: "#c5a4ff", ring: "#eadcff", signature: "#cfadff",
    wave: "beacon", tone: 790, resource: "crystal", amount: 20,
  },
];

export const RESOURCE_INFO = {
  helium: { name: "Helium-3", short: "HE-3", color: COLORS.helium, icon: "◈" },
  crystal: { name: "Xenocrystal", short: "XENO", color: COLORS.crystal, icon: "✧" },
  spore: { name: "Spore Sample", short: "SPORE", color: COLORS.spore, icon: "✿" },
};

export const STARTING_RESOURCES = { helium: 0, crystal: 0, spore: 0 };
export const STARTING_FUEL = 100;
export const STARTING_HULL = 100;
export const SONAR_RANGE = 620;
export const GRAVITY_STRENGTH = 3.2;
export const SURVEY_RANGE = 82;
export const SURVEY_SECONDS = 3;
export const THRUST_ACCEL = 150;
export const BRAKE_ACCEL = 82;
export const TURN_RATE = 2.65;
export const MAX_SPEED = 430;
export const BOUNDARY_RADIUS = 1840;
export const ASTEROID_BELT = { inner: 550, outer: 680, count: 44 };
export const FLARE = { period: 58, warning: 6, duration: 4, radius: 390 };
