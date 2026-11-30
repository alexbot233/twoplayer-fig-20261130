// Deterministic screenshot scenes. Each mode starts a real match, sets up a plausible position and
// runs the real simulation with a scripted controller for a fixed number of 1/60 s steps; no timers
// and no animation loop are involved. The same seed therefore produces the same frame every time.

import { STEP } from './config.js';
import { createSparringBot } from './ai.js';
import { poseVictory } from './fighters.js';
import { createMatch, SCREEN } from './rounds.js';
import { createRandom } from './random.js';

const EMPTY = {};

/** Run `count` fixed steps of `script`, stopping early when `done(tick, events)` says so. */
function advance(match, count, script, done) {
  for (let tick = 0; tick < count; tick += 1) {
    match.step(STEP, script(tick));
    if (done !== undefined && done(tick, match.state.events)) return tick;
  }
  return count - 1;
}

function openingStrike(match, tick, bot) {
  const p1 = { heavy: tick === 2 };
  const p2 = tick < 15 ? EMPTY : bot(tick, match.state);
  return { p1, p2 };
}

/** Stage one of ?shot=title|fight|ko|end and return the match to paint once. */
export function stageShot(name, seed = 1) {
  const number = Number.isFinite(seed) ? seed | 0 : 1;
  const match = createMatch(createRandom(number ^ 0x5bf03635));
  const state = match.state;
  state.elapsed = 4.3;

  if (name === 'title') {
    state.screen = SCREEN.TITLE;
    state.fighters[0].walkPhase = 0.6;
    state.fighters[1].walkPhase = 2.1;
    return match;
  }

  match.startMatch();
  state.events.length = 0;
  state.screen = SCREEN.FIGHT;
  state.stateTime = 0;
  // The action frame is round one, so its Round 1 / Fight! plate reads as the opening moment;
  // the KO and winner frames are later rounds of the same seeded duel.
  state.wins[0] = name === 'fight' ? 0 : name === 'end' ? 2 : 1;
  state.wins[1] = name === 'end' ? 1 : 0;
  state.round = name === 'fight' ? 1 : name === 'end' ? 3 : 2;

  const [bram, vesper] = state.fighters;
  bram.x = 522;
  vesper.x = 668;
  bram.facing = 1;
  vesper.facing = -1;

  if (name === 'end') {
    bram.health = 64;
    bram.healthLag = 64;
    vesper.health = 0;
    vesper.healthLag = 0;
    vesper.state = 'ko';
    vesper.stateTime = 1;
    poseVictory(bram);
    state.screen = SCREEN.MATCH_OVER;
    state.matchWinner = 0;
    state.stateTime = 1.4;
    state.timer = 0;
    return match;
  }

  bram.health = name === 'ko' ? 78 : 84;
  bram.healthLag = bram.health;
  vesper.health = name === 'ko' ? 9 : 57;
  vesper.healthLag = vesper.health;
  bram.meter = name === 'ko' ? 62 : 42;
  vesper.meter = name === 'ko' ? 28 : 70;
  state.timer = name === 'ko' ? 12.4 : 31.6;

  const bot = createSparringBot(1, number + 17);
  if (name === 'ko') {
    advance(match, 120, (tick) => openingStrike(match, tick, bot),
      (tick, events) => events.some((event) => event.type === 'ko'));
    // Let the impact effects bloom and the loser begin to fall, then freeze the frame.
    advance(match, 22, () => ({ p1: EMPTY, p2: EMPTY }));
    return match;
  }

  // The fight frame catches the heavy blow a few frames into hitstop: the result is early enough in
  // the clock that the round-start banner is still up, and later runs paint exactly the same plate.
  advance(match, 60, (tick) => openingStrike(match, tick, bot),
    (tick, events) => events.some((event) => event.type === 'hit'));
  advance(match, 4, () => ({ p1: EMPTY, p2: EMPTY }));
  return match;
}
