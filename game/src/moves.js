// Move data and hitbox geometry. Each move has a startup, an active window and a recovery, so
// whiffing costs real time and reading the opponent matters. Distances are measured from the
// fighter's centre; `top` and `bottom` are heights above the feet. `height` decides what guard
// covers it: standing guards high and mid, crouching guards low and mid. Heavy startups are a touch
// longer than light ones on purpose, so a fast light is the spacing check and a heavy is the punish.

const bram = {
  light: {
    key: 'light', name: 'Cast-Iron Jab', startup: 0.06, active: 0.08, recovery: 0.14,
    damage: 6, chip: 1, hitstun: 0.19, blockstun: 0.10, push: 150, meterGain: 10,
    start: 16, reach: 76, top: 130, bottom: 62, height: 'high', shake: 3, hitstop: 'light',
  },
  lowLight: {
    key: 'lowLight', name: 'Low Hook', startup: 0.08, active: 0.08, recovery: 0.17,
    damage: 5, chip: 1, hitstun: 0.20, blockstun: 0.11, push: 130, meterGain: 9,
    start: 14, reach: 84, top: 56, bottom: 0, height: 'low', shake: 3, hitstop: 'light',
  },
  heavy: {
    key: 'heavy', name: 'Anvil Crusher', startup: 0.198, active: 0.10, recovery: 0.28,
    damage: 14, chip: 2, hitstun: 0.34, blockstun: 0.20, push: 270, meterGain: 15,
    start: 20, reach: 112, top: 136, bottom: 32, height: 'mid', shake: 9, hitstop: 'heavy',
  },
  lowHeavy: {
    key: 'lowHeavy', name: 'Foundry Sweep', startup: 0.154, active: 0.10, recovery: 0.33,
    damage: 11, chip: 2, hitstun: 0.44, blockstun: 0.19, push: 210, meterGain: 12,
    start: 18, reach: 126, top: 46, bottom: 0, height: 'low', knockdown: true, shake: 7, hitstop: 'heavy',
  },
  special: {
    key: 'special', name: 'Furnace Rise', startup: 0.09, active: 0.34, recovery: 0.31,
    damage: 19, chip: 4, hitstun: 0.46, blockstun: 0.24, push: 340, meterGain: 0, meterCost: 50,
    start: 10, reach: 88, top: 182, bottom: 18, height: 'mid', rise: 780, lunge: 250,
    invuln: 0.13, shake: 14, hitstop: 'special',
  },
};

const vesper = {
  light: {
    key: 'light', name: 'Pike Tip', startup: 0.10, active: 0.09, recovery: 0.18,
    damage: 6, chip: 1, hitstun: 0.18, blockstun: 0.10, push: 140, meterGain: 10,
    start: 22, reach: 122, top: 136, bottom: 72, height: 'high', shake: 3, hitstop: 'light',
  },
  lowLight: {
    key: 'lowLight', name: 'Ankle Prick', startup: 0.11, active: 0.08, recovery: 0.19,
    damage: 5, chip: 1, hitstun: 0.19, blockstun: 0.11, push: 125, meterGain: 9,
    start: 20, reach: 112, top: 52, bottom: 0, height: 'low', shake: 3, hitstop: 'light',
  },
  heavy: {
    key: 'heavy', name: 'Full Thrust', startup: 0.242, active: 0.12, recovery: 0.35,
    damage: 13, chip: 2, hitstun: 0.30, blockstun: 0.19, push: 250, meterGain: 14,
    start: 26, reach: 182, top: 128, bottom: 40, height: 'mid', shake: 8, hitstop: 'heavy',
  },
  lowHeavy: {
    key: 'lowHeavy', name: 'Reaping Arc', startup: 0.198, active: 0.10, recovery: 0.37,
    damage: 10, chip: 2, hitstun: 0.42, blockstun: 0.18, push: 195, meterGain: 12,
    start: 24, reach: 164, top: 42, bottom: 0, height: 'low', knockdown: true, shake: 7, hitstop: 'heavy',
  },
  special: {
    key: 'special', name: 'Lance Volley', startup: 0.14, active: 0.08, recovery: 0.30,
    damage: 0, chip: 0, hitstun: 0, blockstun: 0, push: 0, meterGain: 0, meterCost: 50,
    start: 40, reach: 0, top: 0, bottom: 0, height: 'mid', projectile: {
      speed: 730, damage: 13, chip: 3, hitstun: 0.30, blockstun: 0.18, push: 230,
      top: 116, bottom: 46, width: 54, height: 62, life: 1.5, shake: 8, hitstop: 'heavy',
    },
    shake: 4, hitstop: 'block',
  },
};

export const MOVE_SETS = { bram, vesper };

/** The move a fighter's button asks for, given whether it is crouching. */
export function getMove(fighterId, button, crouching) {
  const set = MOVE_SETS[fighterId];
  if (button === 'special') return set.special;
  if (button === 'light') return crouching ? set.lowLight : set.light;
  if (button === 'heavy') return crouching ? set.lowHeavy : set.heavy;
  return null;
}

/** Where a move is in its animation at `elapsed` seconds. */
export function attackPhase(move, elapsed) {
  if (elapsed < move.startup) return 'startup';
  if (elapsed < move.startup + move.active) return 'active';
  if (elapsed < move.startup + move.active + move.recovery) return 'recovery';
  return 'done';
}

/** Total duration of a move, in seconds. */
export function moveDuration(move) {
  return move.startup + move.active + move.recovery;
}

/** The active hitbox of an attacker, or null when it cannot hit right now. */
export function activeHitbox(fighter) {
  if (fighter.state !== 'attack' || fighter.attack === null || fighter.attack.hitDone) return null;
  const move = fighter.attack.move;
  if (attackPhase(move, fighter.attack.elapsed) !== 'active' || move.reach === 0) return null;
  const near = fighter.x + fighter.facing * move.start;
  const far = near + fighter.facing * move.reach;
  return {
    x: Math.min(near, far),
    y: fighter.y - move.top,
    width: move.reach,
    height: move.top - move.bottom,
    heightBand: move.height,
    move,
  };
}

/** The projectile a special spawns, positioned just ahead of its caster. */
export function createProjectile(owner, move) {
  const spec = move.projectile;
  return {
    owner: owner.index,
    x: owner.x + owner.facing * 46,
    y: owner.y - (spec.top + spec.bottom) / 2,
    vx: owner.facing * spec.speed,
    width: spec.width,
    height: spec.height,
    life: spec.life,
    spec,
    dead: false,
    trail: 0,
  };
}
