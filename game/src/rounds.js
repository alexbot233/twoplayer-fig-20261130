// Round and match flow: title -> round intro -> fight -> KO -> result -> next round -> winner screen.
// The first fighter to two round wins takes the duel; a time-up draw replays the round. This module
// owns the clock and the score but knows nothing about drawing or sound.

import { FIELD, FIGHTERS, ROUND_SECONDS, ROUNDS_TO_WIN, SCENE_TIME } from './config.js';
import { stepCombat } from './combat.js';
import { createEffects } from './fx.js';
import { createFighter, poseVictory, resetFighter, updateFighter } from './fighters.js';

export const SCREEN = {
  TITLE: 'title',
  INTRO: 'intro',
  FIGHT: 'fight',
  KO: 'ko',
  RESULT: 'result',
  MATCH_OVER: 'matchOver',
};

/** Build a match. `random` is only used for effects, so a seed reproduces a whole scene. */
export function createMatch(random) {
  const fighters = [createFighter('bram'), createFighter('vesper')];
  const effects = createEffects(random);
  const state = {
    screen: SCREEN.TITLE,
    round: 1,
    wins: [0, 0],
    timer: ROUND_SECONDS,
    stateTime: 0,
    elapsed: 0,
    roundWinner: -1,
    matchWinner: -1,
    reason: '',
    paused: false,
    fighters,
    projectiles: [],
    effects,
    events: [],
  };

  function poseCorners() {
    resetFighter(fighters[0], FIGHTERS.bram.startX, 1, false);
    resetFighter(fighters[1], FIGHTERS.vesper.startX, -1, false);
  }

  function beginRound(keepMeter) {
    poseCorners();
    state.projectiles.length = 0;
    state.effects.reset();
    state.timer = ROUND_SECONDS;
    state.stateTime = 0;
    state.roundWinner = -1;
    state.reason = '';
    state.screen = SCREEN.INTRO;
    state.events.push({ type: 'roundStart', round: state.round });
  }

  function startMatch() {
    state.wins[0] = 0;
    state.wins[1] = 0;
    state.round = 1;
    state.matchWinner = -1;
    state.events.push({ type: 'matchStart' });
    beginRound(false);
  }

  function endRound(winner, reason) {
    state.roundWinner = winner;
    state.reason = reason;
    state.stateTime = 0;
    state.screen = SCREEN.KO;
    if (winner >= 0) state.wins[winner] += 1;
    state.events.push({ type: 'roundEnd', winner, reason });
  }

  /** Advance the match one fixed step. `intents` is `{ p1, p2 }` from input.js or a script. */
  function step(dt, intents) {
    state.events.length = 0;
    state.elapsed += dt;
    state.stateTime += dt;
    state.effects.update(dt);

    switch (state.screen) {
      case SCREEN.TITLE:
        fighters[0].walkPhase += dt * 1.4;
        fighters[1].walkPhase += dt * 1.1;
        return;

      case SCREEN.INTRO:
        if (state.stateTime >= SCENE_TIME.intro) {
          state.stateTime = 0;
          state.screen = SCREEN.FIGHT;
          state.events.push({ type: 'bell' });
        }
        return;

      case SCREEN.FIGHT: {
        state.timer = Math.max(0, state.timer - dt);
        const p1 = intents?.p1 ?? {};
        const p2 = intents?.p2 ?? {};
        // Fighters may be frozen by hitstop; their own update handles that, in the same order
        // every frame, which is what makes a seeded scene repeatable.
        updateOne(0, p1, dt);
        updateOne(1, p2, dt);
        stepCombat(state, dt);
        const ko = state.events.find((event) => event.type === 'ko');
        if (ko !== undefined) {
          endRound(ko.winner, 'K.O.');
        } else if (state.timer <= 0) {
          const health = fighters[0].health - fighters[1].health;
          endRound(Math.abs(health) < 1 ? -1 : health > 0 ? 0 : 1, 'TIME');
        }
        return;
      }

      case SCREEN.KO:
        // The loser's fall continues through the slow, silent KO beat.
        fighters[state.roundWinner === 0 ? 1 : 0].stateTime += dt;
        if (state.stateTime >= SCENE_TIME.ko) {
          state.stateTime = 0;
          state.screen = SCREEN.RESULT;
          state.events.push({ type: 'result' });
        }
        return;

      case SCREEN.RESULT:
        if (state.stateTime >= SCENE_TIME.result) {
          if (state.roundWinner >= 0 && state.wins[state.roundWinner] >= ROUNDS_TO_WIN) {
            state.matchWinner = state.roundWinner;
            state.screen = SCREEN.MATCH_OVER;
            state.stateTime = 0;
            fighters[state.matchWinner].y = FIELD.groundY;
            poseVictory(fighters[state.matchWinner]);
            fighters[1 - state.matchWinner].state = 'ko';
            state.events.push({ type: 'matchEnd', winner: state.matchWinner });
          } else {
            if (state.roundWinner >= 0) state.round += 1;
            beginRound(true);
          }
        }
        return;

      case SCREEN.MATCH_OVER:
        fighters[state.matchWinner].walkPhase += dt * 1.8;
        if (state.stateTime > 0.8 && state.effects.particles.length < 8) {
          state.effects.spawnTrail(120 + (state.stateTime * 170) % 1040, 580, '#ffd88a');
        }
        return;

      default:
        return;
    }
  }

  function updateOne(index, intent, dt) {
    updateFighter(fighters[index], intent, fighters[1 - index], dt, state);
  }

  poseCorners();
  return { state, startMatch, step, resetPositions: poseCorners };
}
