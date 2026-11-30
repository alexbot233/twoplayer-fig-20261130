// One keyboard, two players. Held keys give movement, guard and crouch; button presses are latched
// on the keydown edge so a tap between two frames is never lost. A second tap of a direction within
// a quarter-second becomes a dash. The exported maps are also the legend on the title screen.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  light: 'KeyK', heavy: 'KeyL', special: 'Semicolon',
  lightAlt: 'Numpad1', heavyAlt: 'Numpad2', specialAlt: 'Numpad3',
};

const CONFIRM = ['Space', 'Enter'];
const PAUSE = ['KeyP', 'Escape'];
const MUTE = ['KeyM'];
const REMATCH = ['KeyR'];
const DASH_WINDOW = 0.28;

function watchedCodes() {
  const codes = new Set([...CONFIRM, ...PAUSE, ...MUTE, ...REMATCH]);
  for (const map of [P1_KEYS, P2_KEYS]) for (const code of Object.values(map)) codes.add(code);
  return codes;
}

export function createInput() {
  const codes = watchedCodes();
  const held = new Set();
  const pressed = new Set();
  const lastTap = [new Map(), new Map()];
  const dashes = [0, 0];

  function keyTime() {
    return performance.now() / 1000;
  }

  window.addEventListener('keydown', (event) => {
    if (!codes.has(event.code)) return;
    event.preventDefault();
    if (!held.has(event.code)) {
      pressed.add(event.code);
      [P1_KEYS, P2_KEYS].forEach((map, player) => {
        const direction = event.code === map.left ? -1 : event.code === map.right ? 1 : 0;
        if (direction === 0) return;
        const previous = lastTap[player].get(direction) ?? -10;
        const now = keyTime();
        if (now - previous <= DASH_WINDOW) dashes[player] = direction;
        lastTap[player].set(direction, now);
      });
    }
    held.add(event.code);
  });

  window.addEventListener('keyup', (event) => {
    if (!codes.has(event.code)) return;
    event.preventDefault();
    held.delete(event.code);
  });

  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
    dashes[0] = 0;
    dashes[1] = 0;
  });

  function intentFor(map, player) {
    const down = (code) => held.has(code);
    const hit = (code, alt) => pressed.has(code) || (alt !== undefined && pressed.has(alt));
    return {
      left: down(map.left),
      right: down(map.right),
      up: pressed.has(map.up),
      down: down(map.down),
      light: hit(map.light, map.lightAlt),
      heavy: hit(map.heavy, map.heavyAlt),
      special: hit(map.special, map.specialAlt),
      dashDir: dashes[player],
    };
  }

  return {
    /** Take this frame's presses exactly once and clear the one-shot latches. */
    take() {
      const result = {
        p1: intentFor(P1_KEYS, 0),
        p2: intentFor(P2_KEYS, 1),
        confirm: CONFIRM.some((code) => pressed.has(code)),
        pause: PAUSE.some((code) => pressed.has(code)),
        mute: MUTE.some((code) => pressed.has(code)),
        rematch: REMATCH.some((code) => pressed.has(code)),
      };
      pressed.clear();
      dashes[0] = 0;
      dashes[1] = 0;
      return result;
    },
  };
}
