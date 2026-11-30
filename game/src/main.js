// Boot for IRON & VEIL. In play, one animation loop reads the keyboard once per frame and advances
// the simulation in fixed 1/60 s steps. With ?shot=title|fight|ko|end, no loop starts: a seeded scene
// is staged by shots.js, painted once and flagged with window.__shotReady for a headless browser.

import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createMatch, SCREEN } from './rounds.js';
import { createRenderer } from './render.js';
import { createRandom } from './random.js';
import { stageShot } from './shots.js';

/** A long stall (a hidden tab) is dropped rather than replayed in one burst. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam >>> 0 : Date.now() >>> 0;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function announce(message) {
  if (status !== null) status.textContent = message;
}

/** Sound and announcements for this step's simulation events. */
function react(events, state, audio) {
  for (let i = 0; i < events.length; i += 1) {
    const event = events[i];
    switch (event.type) {
      case 'hit':
        audio.hit(event.damage >= 12 ? 'heavy' : 'light');
        if (event.attacker === 0) announce(`Bram lands a blow. Vesper has ${Math.ceil(state.fighters[1].health)} health.`);
        else announce(`Vesper lands a blow. Bram has ${Math.ceil(state.fighters[0].health)} health.`);
        break;
      case 'block': audio.block(); break;
      case 'whiff': audio.whiff(); break;
      case 'jump': audio.jump(); break;
      case 'dash': audio.dash(); break;
      case 'bell': audio.bell(); announce('Fight!'); break;
      case 'cast': audio.cast(); break;
      case 'rise': audio.rise(); break;
      case 'empty': audio.empty(); break;
      case 'ko':
        audio.ko();
        announce(`Knockout. ${state.fighters[event.winner].stats.name} wins the round.`);
        break;
      case 'roundEnd':
        announce(event.winner < 0 ? 'Time up. A draw.' : `${state.fighters[event.winner].stats.name} takes round ${state.round}.`);
        break;
      case 'matchEnd':
        announce(`${state.fighters[event.winner].stats.name} wins the duel. Press R for a rematch.`);
        break;
      default: break;
    }
  }
}

function runGame() {
  const match = createMatch(createRandom(seed));
  const state = match.state;
  const input = createInput();
  const audio = createAudio();
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const keys = input.take();

    if (keys.mute) {
      audio.muted = !audio.muted;
      announce(audio.toggle());
    }
    if (keys.pause && state.screen !== SCREEN.TITLE && state.screen !== SCREEN.MATCH_OVER) {
      state.paused = !state.paused;
      announce(state.paused ? 'Paused.' : 'Resuming.');
    }
    if (state.paused) {
      accumulator = 0;
      renderer.draw(match);
      return;
    }

    if (keys.confirm || keys.rematch) {
      if (state.screen === SCREEN.TITLE || state.screen === SCREEN.MATCH_OVER) {
        match.startMatch();
        audio.menu();
        announce(`Round ${state.round}. Get ready.`);
      }
    }

    let firstStep = true;
    while (accumulator >= STEP) {
      // A press is edge-latched once per frame, so only the first fixed step receives it.
      const intents = {
        p1: firstStep ? keys.p1 : { ...keys.p1, up: false, light: false, heavy: false, special: false, dashDir: 0 },
        p2: firstStep ? keys.p2 : { ...keys.p2, up: false, light: false, heavy: false, special: false, dashDir: 0 },
      };
      match.step(STEP, intents);
      react(state.events, state, audio);
      firstStep = false;
      accumulator -= STEP;
    }
    renderer.draw(match);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.screen === SCREEN.FIGHT) {
      state.paused = true;
      announce('Paused.');
    }
  });

  announce('IRON and VEIL. Press Enter or Space to duel.');
  requestAnimationFrame(frame);
}

if (shotName !== null) {
  document.title = `IRON & VEIL — ${shotName}`;
  const staged = stageShot(shotName, seed);
  requestAnimationFrame(() => {
    renderer.draw(staged);
    window.__shotReady = true;
  });
} else {
  runGame();
}
