// Collision geometry and movement resolution: raw rectangles, gravity, ground clamping and the
// pushboxes that stop the two fighters standing inside one another. No game rules live here.

import { FIELD, GRAVITY, WALL_MARGIN } from './config.js';

/** Axis-aligned overlap of two boxes. */
export function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/** The body a hitbox tests against. Crouching shrinks it; jumping tucks it slightly. */
export function hurtbox(fighter) {
  const stats = fighter.stats;
  const height = fighter.crouching && !fighter.airborne
    ? stats.crouchHeight
    : fighter.airborne ? stats.standHeight * 0.86 : stats.standHeight;
  return {
    x: fighter.x - stats.hurtWidth / 2,
    y: fighter.y - height,
    width: stats.hurtWidth,
    height,
  };
}

/** Apply gravity and the floor; returns true on the frame the fighter lands. */
export function integrate(fighter, dt) {
  let landed = false;
  fighter.vy += GRAVITY * dt;
  fighter.y += fighter.vy * dt;
  if (fighter.y >= FIELD.groundY) {
    fighter.y = FIELD.groundY;
    if (fighter.vy > 0) landed = true;
    fighter.vy = 0;
    fighter.airborne = false;
  } else {
    fighter.airborne = true;
  }
  fighter.x += fighter.vx * dt;
  const limit = WALL_MARGIN + fighter.stats.pushWidth / 2;
  if (fighter.x < limit) {
    fighter.x = limit;
    if (fighter.vx < 0) fighter.vx = 0;
  } else if (fighter.x > FIELD.width - limit) {
    fighter.x = FIELD.width - limit;
    if (fighter.vx > 0) fighter.vx = 0;
  }
  return landed;
}

/** Keep both bodies on their own side of one another, unless one is clearly above the other. */
export function resolvePushboxes(a, b) {
  if (Math.abs(a.y - b.y) > 92) return;
  const minimum = (a.stats.pushWidth + b.stats.pushWidth) / 2;
  const delta = b.x - a.x;
  const distance = Math.abs(delta);
  if (distance >= minimum) return;
  const push = (minimum - distance) / 2;
  const direction = delta >= 0 ? 1 : -1;
  a.x -= direction * push;
  b.x += direction * push;
  const limit = WALL_MARGIN + 26;
  a.x = Math.max(limit, Math.min(FIELD.width - limit, a.x));
  b.x = Math.max(limit, Math.min(FIELD.width - limit, b.x));
}
