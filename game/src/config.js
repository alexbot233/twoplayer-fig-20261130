// IRON & VEIL — all tuning numbers, dimensions and colours live here. The simulation uses a fixed
// 1280x720 logical stage; the renderer only scales that stage to the window. Nothing in this file
// depends on the browser or on screen size.

export const FIELD = { width: 1280, height: 720, groundY: 604 };

/** Fixed simulation step: 60 updates a second, whatever the display does. */
export const STEP = 1 / 60;

export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const METER_MAX = 100;
export const GRAVITY = 2150;
export const WALL_MARGIN = 44;

/** Freeze frames on impact: the fighters hold their pose while sparks and shake carry the hit. */
export const HITSTOP = { light: 0.055, heavy: 0.12, special: 0.15, block: 0.045, chip: 0.05 };

/** Durations, in seconds, of the between-round scenes. */
export const SCENE_TIME = { intro: 1.65, ko: 1.5, result: 2.0 };

/** How long the ROUND n / FIGHT! plate lingers after the bell (match-clock time, never wall time). */
export const ROUND_BANNER_TIME = 1.45;

export const PALETTE = {
  backdrop: '#070c13',
  skyTop: '#0a1422',
  skyMid: '#16293b',
  skyLow: '#294351',
  haze: '#426b78',
  moon: '#e9c98a',
  spire: '#0d1825',
  floor: '#101d29',
  floorEdge: '#33596a',
  lantern: '#ffb866',
  ember: '#ff8b4a',
  text: '#f5f1e6',
  muted: '#93a8b5',
  panel: 'rgba(9, 18, 29, 0.88)',
  amber: '#ffab52',
  amberDeep: '#e36032',
  cyan: '#6be1ee',
  violet: '#a78cff',
  cream: '#fff0cf',
  white: '#ffffff',
};

/** One palette per fighter: armour, cloth, light and shadow. Both are original canvas drawings. */
export const FIGHTERS = {
  bram: {
    id: 'bram',
    name: 'BRAM',
    epithet: 'THE FURNACE',
    maxHealth: 100,
    speed: 306,
    backSpeed: 254,
    jump: 726,
    pushWidth: 62,
    hurtWidth: 54,
    standHeight: 154,
    crouchHeight: 88,
    armour: '#8c4a30',
    armourLight: '#d98a47',
    cloth: '#41242a',
    light: PALETTE.amber,
    glow: '#ff7b38',
    dark: '#24151a',
    startX: 420,
  },
  vesper: {
    id: 'vesper',
    name: 'VESPER',
    epithet: 'THE GREY PIKE',
    maxHealth: 92,
    speed: 242,
    backSpeed: 278,
    jump: 688,
    pushWidth: 52,
    hurtWidth: 46,
    standHeight: 170,
    crouchHeight: 96,
    armour: '#3f6780',
    armourLight: '#79c4d4',
    cloth: '#302a55',
    light: PALETTE.cyan,
    glow: '#7ae7f4',
    dark: '#161b32',
    startX: 860,
  },
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
