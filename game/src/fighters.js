// Fighter state and its state machine: standing, walking, crouching, jumping, dashing, guarding,
// attacking, hitstun, blockstun and knockout. Moves come from moves.js; box geometry from physics.js.
// A short input buffer makes buttons feel responsive without letting the simulation run ahead.

import { FIELD, FIGHTERS, METER_MAX } from './config.js';
import { attackPhase, createProjectile, getMove } from './moves.js';
import { integrate } from './physics.js';

const ACTIONABLE = new Set(['idle', 'walk', 'crouch', 'jump']);

/** A fresh fighter of the given archetype, placed at its corner of the stage. */
export function createFighter(id) {
  const stats = FIGHTERS[id];
  return {
    id,
    index: id === 'bram' ? 0 : 1,
    stats,
    x: stats.startX,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing: id === 'bram' ? 1 : -1,
    airborne: false,
    crouching: false,
    blocking: false,
    health: stats.maxHealth,
    healthLag: stats.maxHealth,
    meter: 0,
    state: 'idle',
    stateTime: 0,
    stunTime: 0,
    attack: null,
    hitstop: 0,
    invuln: 0,
    flash: 0,
    combo: 0,
    walkPhase: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashDir: 0,
    buffer: null,
    knockdown: false,
    victory: false,
    lastMove: '',
  };
}

/** Put a fighter back at `x` for a new round; meter carries over between rounds of one match. */
export function resetFighter(fighter, x, facing, keepMeter) {
  fighter.x = x;
  fighter.y = FIELD.groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.airborne = false;
  fighter.crouching = false;
  fighter.blocking = false;
  fighter.health = fighter.stats.maxHealth;
  fighter.healthLag = fighter.stats.maxHealth;
  if (!keepMeter) fighter.meter = 0;
  fighter.state = 'idle';
  fighter.stateTime = 0;
  fighter.stunTime = 0;
  fighter.attack = null;
  fighter.hitstop = 0;
  fighter.invuln = 0;
  fighter.flash = 0;
  fighter.combo = 0;
  fighter.walkPhase = 0;
  fighter.dashTime = 0;
  fighter.dashCooldown = 0;
  fighter.dashDir = 0;
  fighter.buffer = null;
  fighter.knockdown = false;
  fighter.victory = false;
  fighter.lastMove = '';
}

function startAttack(fighter, button, match) {
  const move = getMove(fighter.id, button, fighter.crouching);
  if (move === null) return false;
  if (move.meterCost !== undefined && fighter.meter < move.meterCost) {
    match.events.push({ type: 'empty', fighter: fighter.id });
    return false;
  }
  if (move.meterCost !== undefined) fighter.meter -= move.meterCost;
  fighter.state = 'attack';
  fighter.stateTime = 0;
  fighter.attack = { move, elapsed: 0, hitDone: false, spawned: false, launched: false };
  fighter.crouching = move.key.startsWith('low');
  fighter.blocking = false;
  fighter.lastMove = move.name;
  match.events.push({ type: 'attack', fighter: fighter.id, name: move.name, special: button === 'special' });
  return true;
}

/** Whether the fighter is holding away from its opponent (the guard input). */
function holdingBack(fighter, intent) {
  return (fighter.facing === 1 && intent.left) || (fighter.facing === -1 && intent.right);
}

/** Advance one fighter by one fixed step. `intent` is a plain object of held flags and presses. */
export function updateFighter(fighter, intent, opponent, dt, match) {
  fighter.flash = Math.max(0, fighter.flash - dt);
  fighter.invuln = Math.max(0, fighter.invuln - dt);
  if (fighter.healthLag > fighter.health) fighter.healthLag = Math.max(fighter.health, fighter.healthLag - dt * 54);

  // Impact freeze holds the pose but still drains the timers that end it.
  if (fighter.hitstop > 0) {
    fighter.hitstop = Math.max(0, fighter.hitstop - dt);
    return;
  }

  fighter.stateTime += dt;
  fighter.dashCooldown = Math.max(0, fighter.dashCooldown - dt);
  if (fighter.buffer !== null) {
    fighter.buffer.time -= dt;
    if (fighter.buffer.time <= 0) fighter.buffer = null;
  }

  if (fighter.state === 'ko') return;

  const actionable = ACTIONABLE.has(fighter.state);
  if (actionable && Math.abs(opponent.x - fighter.x) > 4 && fighter.state !== 'jump') {
    fighter.facing = opponent.x > fighter.x ? 1 : -1;
  }

  // A low move keeps the crouching pose (and low hurtbox) for its whole animation.
  if (actionable) {
    fighter.crouching = !fighter.airborne && intent.down;
    fighter.blocking = !fighter.airborne && holdingBack(fighter, intent);
  } else if (fighter.state !== 'attack') {
    fighter.crouching = false;
    fighter.blocking = false;
  }

  if (fighter.state === 'hitstun' || fighter.state === 'blockstun') {
    fighter.vx *= Math.exp(-6 * dt);
    if (fighter.stateTime >= fighter.stunTime && !fighter.airborne) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.knockdown = false;
      fighter.crouching = false;
    }
  } else if (fighter.state === 'dash') {
    fighter.dashTime -= dt;
    fighter.vx = fighter.dashDir * 545;
    if (fighter.dashTime <= 0) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
    }
  } else if (fighter.state === 'attack') {
    const attack = fighter.attack;
    const move = attack.move;
    attack.elapsed += dt;
    if (!attack.launched && move.rise !== undefined && attack.elapsed >= move.startup) {
      attack.launched = true;
      fighter.vy = -move.rise;
      fighter.vx = fighter.facing * move.lunge;
      fighter.invuln = Math.max(fighter.invuln, move.invuln);
      match.events.push({ type: 'rise', fighter: fighter.id });
    }
    if (!attack.spawned && move.projectile !== undefined && attack.elapsed >= move.startup) {
      attack.spawned = true;
      match.projectiles.push(createProjectile(fighter, move));
      match.events.push({ type: 'cast', fighter: fighter.id });
    }
    if (attackPhase(move, attack.elapsed) === 'done') {
      if (!attack.hitDone) match.events.push({ type: 'whiff', fighter: fighter.id, name: move.name });
      fighter.attack = null;
      fighter.state = fighter.airborne ? 'jump' : 'idle';
      fighter.stateTime = 0;
      fighter.crouching = false;
    }
  } else {
    // Actionable: a buffered button goes first, then this frame's fresh press.
    let button = null;
    if (fighter.buffer !== null && actionable) {
      button = fighter.buffer.button;
      fighter.buffer = null;
    } else if (intent.special) button = 'special';
    else if (intent.light) button = 'light';
    else if (intent.heavy) button = 'heavy';

    if (button !== null && startAttack(fighter, button, match)) {
      // startAttack installed the attack state; movement this frame belongs to the move.
    } else if (intent.dashDir && !fighter.airborne && fighter.dashCooldown === 0) {
      fighter.state = 'dash';
      fighter.stateTime = 0;
      fighter.dashTime = 0.19;
      fighter.dashCooldown = 0.62;
      fighter.dashDir = intent.dashDir;
      fighter.vx = intent.dashDir * 545;
      fighter.invuln = Math.max(fighter.invuln, 0.05);
      match.events.push({ type: 'dash', fighter: fighter.id });
    } else if (intent.up && !fighter.airborne) {
      fighter.vy = -fighter.stats.jump;
      fighter.airborne = true;
      fighter.state = 'jump';
      fighter.stateTime = 0;
      match.events.push({ type: 'jump', fighter: fighter.id });
    } else if (intent.left !== intent.right) {
      const direction = intent.left ? -1 : 1;
      const speed = fighter.blocking && direction === -fighter.facing
        ? fighter.stats.backSpeed
        : fighter.stats.speed;
      fighter.vx = direction * speed;
      fighter.state = fighter.airborne ? 'jump' : 'walk';
      if (!fighter.airborne) fighter.walkPhase += dt * 11;
    } else {
      fighter.vx *= Math.exp(-14 * dt);
      fighter.state = fighter.airborne ? 'jump' : fighter.crouching ? 'crouch' : 'idle';
      if (!fighter.airborne && !fighter.crouching) fighter.walkPhase += dt * 1.6;
    }

    if (intent.light || intent.heavy || intent.special) {
      const pressed = intent.special ? 'special' : intent.heavy ? 'heavy' : 'light';
      if (fighter.state !== 'attack' && fighter.buffer === null) fighter.buffer = { button: pressed, time: 0.13 };
    }
  }

  const landed = integrate(fighter, dt);
  if (landed) {
    match.events.push({ type: 'land', fighter: fighter.id, x: fighter.x });
    if ((fighter.state === 'hitstun' || fighter.state === 'blockstun') && fighter.stateTime >= fighter.stunTime) {
      fighter.state = 'idle';
      fighter.stateTime = 0;
      fighter.knockdown = false;
    } else if (fighter.state === 'jump') {
      fighter.state = 'idle';
      fighter.stateTime = 0;
    }
    if (fighter.attack !== null && fighter.attack.move.rise !== undefined) {
      fighter.attack = null;
      fighter.state = 'idle';
      fighter.stateTime = 0;
    }
  }
}

/** Give the winner a pose for the match-over screen. */
export function poseVictory(fighter) {
  fighter.state = 'idle';
  fighter.stateTime = 0;
  fighter.victory = true;
  fighter.attack = null;
  fighter.crouching = false;
  fighter.blocking = false;
  fighter.vx = 0;
}

/** Add meter without going past the cap. */
export function gainMeter(fighter, amount) {
  fighter.meter = Math.min(METER_MAX, fighter.meter + amount);
}
