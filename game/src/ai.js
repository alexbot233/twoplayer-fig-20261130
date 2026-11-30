// A deterministic sparring controller. It is not the game's opponent — IRON & VEIL is strictly two
// human players — but it drives the screenshot scenes so staged frames look like a real exchange:
// approach, guard when a blow is coming, poke at long range, spend meter occasionally.

import { createRandom } from './random.js';

export function createSparringBot(playerIndex, seed = 1) {
  const random = createRandom(seed | 0);
  const bias = 0.04 + random() * 0.05;

  return function next(tick, state) {
    const self = state.fighters[playerIndex];
    const foe = state.fighters[1 - playerIndex];
    const towards = foe.x > self.x ? 1 : -1;
    const distance = Math.abs(foe.x - self.x);
    const intent = {
      left: false, right: false, up: false, down: false,
      light: false, heavy: false, special: false, dashDir: 0,
    };

    const threatened = foe.state === 'attack' && distance < 220;
    if (threatened && tick % 5 !== 0) {
      // Hold away from the opponent: standing guard covers highs and mids.
      if (towards === 1) intent.left = true;
      else intent.right = true;
      if (tick % 17 === 0) intent.down = true;
    } else if (distance > 168) {
      if (towards === 1) intent.right = true;
      else intent.left = true;
    } else if (distance < 96 && tick % 9 < 5) {
      if (towards === 1) intent.left = true;
      else intent.right = true;
    }

    if (distance < 190 && tick % 43 === 0) intent.light = true;
    if (distance < 215 && tick % 97 === 0) intent.heavy = true;
    if (self.meter >= 50 && distance < 560 && tick % 151 === 0) intent.special = true;
    if (distance < 320 && tick % 193 === 0) intent.up = true;
    if (bias > 0 && tick % 107 === 0) intent.down = true;
    return intent;
  };
}
