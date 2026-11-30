// Hit detection and impact resolution. Melee hitboxes exist only during a move's active frames;
// projectiles live in the match state. Blocks check the height band (stand guards high/mid, crouch
// guards low/mid), deal chip that cannot kill, and give both fighters meter.

import { HITSTOP } from './config.js';
import { activeHitbox } from './moves.js';
import { gainMeter } from './fighters.js';
import { hurtbox, overlaps, resolvePushboxes } from './physics.js';

/** Does `defender`'s current guard cover this height band? */
export function guardCovers(defender, band) {
  if (!defender.blocking || defender.airborne) return false;
  if (band === 'mid') return true;
  if (band === 'low') return defender.crouching;
  if (band === 'high') return !defender.crouching;
  return true;
}

/**
 * Apply one connected hit. Returns true when the attack was blocked. `spec` comes from a move or a
 * projectile, and carries its own damage, stun, push, shake and meter values.
 */
export function applyImpact(match, attacker, defender, spec, x, y, band, source) {
  const direction = Math.sign(defender.x - attacker.x) || attacker.facing;
  const blocked = guardCovers(defender, band);
  const effects = match.effects;
  const events = match.events;

  if (blocked) {
    defender.health = Math.max(1, defender.health - (spec.chip ?? 0));
    defender.state = 'blockstun';
    defender.stateTime = 0;
    defender.stunTime = spec.blockstun;
    defender.vx = direction * spec.push * 0.42;
    attacker.vx = -direction * spec.push * 0.18;
    gainMeter(attacker, 6);
    gainMeter(defender, 5);
    defender.hitstop = HITSTOP.block;
    attacker.hitstop = HITSTOP.block;
    effects.spawnBlock(x, y, defender.stats.light);
    effects.addShake(4);
    events.push({ type: 'block', x, y, defender: defender.index, attacker: attacker.index, source });
    return true;
  }

  defender.health = Math.max(0, defender.health - (spec.damage ?? 0));
  defender.state = 'hitstun';
  defender.stateTime = 0;
  defender.stunTime = spec.hitstun;
  defender.vx = direction * spec.push;
  defender.combo = 0;
  attacker.combo += 1;
  gainMeter(attacker, spec.meterGain ?? 12);
  gainMeter(defender, 9);
  defender.flash = 0.17;
  if (spec.knockdown) {
    defender.knockdown = true;
    defender.vy = -355;
  }
  const freeze = HITSTOP[spec.hitstop ?? 'light'] ?? HITSTOP.light;
  defender.hitstop = freeze;
  attacker.hitstop = freeze;
  effects.spawnHit(x, y, spec.hitstop ?? 'light', attacker.stats.light, spec.shake ?? 5);
  effects.addShake(Math.max(spec.shake ?? 5, 6));
  events.push({ type: 'hit', x, y, attacker: attacker.index, defender: defender.index, damage: spec.damage ?? 0, source });

  if (defender.health <= 0) {
    defender.state = 'ko';
    defender.stateTime = 0;
    defender.attack = null;
    defender.crouching = false;
    defender.blocking = false;
    defender.victory = false;
    effects.addShake(18);
    events.push({ type: 'ko', winner: attacker.index, loser: defender.index, x, y });
  }
  return false;
}

/** One fixed step of melee contact, projectile flight and body separation. */
export function stepCombat(match, dt) {
  const fighters = match.fighters;

  for (let index = 0; index < 2; index += 1) {
    const attacker = fighters[index];
    const defender = fighters[1 - index];
    const box = activeHitbox(attacker);
    if (box === null || defender.invuln > 0) continue;
    if (!overlaps(box, hurtbox(defender))) continue;
    attacker.attack.hitDone = true;
    const x = (Math.max(box.x, defender.x - 20) + Math.min(box.x + box.width, defender.x + 20)) / 2;
    const y = box.y + box.height / 2;
    applyImpact(match, attacker, defender, box.move, x, y, box.heightBand, 'melee');
  }

  for (let index = 0; index < match.projectiles.length; index += 1) {
    const projectile = match.projectiles[index];
    if (projectile.dead) continue;
    projectile.x += projectile.vx * dt;
    projectile.life -= dt;
    projectile.trail -= dt;
    if (projectile.trail <= 0) {
      projectile.trail = 0.045;
      match.effects.spawnTrail(projectile.x - Math.sign(projectile.vx) * 18, projectile.y, projectile.owner === 0 ? '#ffab52' : '#6be1ee');
    }
    const box = {
      x: projectile.x - projectile.width / 2,
      y: projectile.y - projectile.height / 2,
      width: projectile.width,
      height: projectile.height,
    };
    const defender = fighters[1 - projectile.owner];
    if (overlaps(box, hurtbox(defender)) && defender.invuln <= 0) {
      applyImpact(match, fighters[projectile.owner], defender, projectile.spec, projectile.x, projectile.y, 'mid', 'projectile');
      projectile.dead = true;
    } else if (projectile.life <= 0 || projectile.x < -60 || projectile.x > 1340) {
      projectile.dead = true;
    }
  }

  // Compact in place: no per-frame array allocation in the projectile pool.
  let write = 0;
  for (let read = 0; read < match.projectiles.length; read += 1) {
    const projectile = match.projectiles[read];
    if (!projectile.dead) {
      match.projectiles[write] = projectile;
      write += 1;
    }
  }
  match.projectiles.length = write;

  resolvePushboxes(fighters[0], fighters[1]);
}
