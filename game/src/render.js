// The arena and the paint order: backdrop, parallax spires, embers and floor, then the fighters,
// projectiles and effects under screen shake, then the HUD and the current screen's overlay. All art
// is canvas primitives; the only time source is the match clock, never a separate animation loop.

import { FIELD, PALETTE } from './config.js';
import { createRandom, range } from './random.js';
import { drawFighter } from './art.js';
import { drawHud } from './hud.js';
import { drawScreen } from './screens.js';
import { SCREEN } from './rounds.js';

function polygon(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Build the fixed ember field once; each ember's height is derived from the match clock. */
function createEmbers() {
  const random = createRandom(0x51ce);
  const embers = [];
  for (let i = 0; i < 42; i += 1) {
    embers.push({
      x: range(random, 20, FIELD.width - 20),
      y: range(random, 0, FIELD.height),
      speed: range(random, 9, 34),
      radius: range(random, 1, 3.2),
      phase: range(random, 0, Math.PI * 2),
      alpha: range(random, 0.2, 0.75),
    });
  }
  return embers;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const embers = createEmbers();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(window.innerWidth * ratio));
    const height = Math.max(1, Math.round(window.innerHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function drawSky(state) {
    const time = state.elapsed;
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    const glow = ctx.createRadialGradient(640, 292, 12, 640, 292, 330);
    glow.addColorStop(0, 'rgba(255, 183, 110, 0.30)');
    glow.addColorStop(0.45, 'rgba(220, 116, 76, 0.11)');
    glow.addColorStop(1, 'rgba(220, 116, 76, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(230, 0, 820, 604);

    // A dim forge sun behind the spires.
    ctx.fillStyle = 'rgba(233, 201, 138, 0.17)';
    ctx.beginPath();
    ctx.arc(640, 270, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(233, 201, 138, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(640, 270, 156, 0, Math.PI * 2);
    ctx.stroke();

    // Distant broken towers, drawn twice at different speeds for parallax.
    polygon(ctx, [[0, 604], [0, 420], [58, 420], [58, 350], [116, 350], [116, 604]], '#101d2c');
    polygon(ctx, [[1164, 604], [1164, 366], [1214, 366], [1214, 322], [1280, 322], [1280, 604]], '#101d2c');
    polygon(ctx, [[228, 604], [258, 448], [286, 448], [320, 604]], PALETTE.spire);
    polygon(ctx, [[942, 604], [978, 430], [1010, 430], [1044, 604]], PALETTE.spire);
    polygon(ctx, [[360, 604], [392, 502], [414, 502], [440, 604]], '#0c1724');
    polygon(ctx, [[850, 604], [880, 486], [902, 486], [928, 604]], '#0c1724');

    // Hanging banners catch the forge light.
    for (const x of [186, 1094]) {
      ctx.fillStyle = 'rgba(255, 174, 102, 0.10)';
      ctx.fillRect(x - 15, 82 + Math.sin(time + x) * 2, 30, 190);
      ctx.strokeStyle = 'rgba(255, 174, 102, 0.35)';
      ctx.strokeRect(x - 15, 82 + Math.sin(time + x) * 2, 30, 190);
    }

    for (let i = 0; i < embers.length; i += 1) {
      const ember = embers[i];
      const y = ((ember.y - time * ember.speed) % FIELD.height + FIELD.height) % FIELD.height;
      const x = ember.x + Math.sin(time * 0.8 + ember.phase) * 9;
      ctx.globalAlpha = ember.alpha;
      ctx.fillStyle = i % 4 === 0 ? PALETTE.amber : PALETTE.lantern;
      ctx.beginPath();
      ctx.arc(x, y, ember.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloor(state) {
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = 'rgba(70, 118, 133, 0.16)';
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 5);
    ctx.strokeStyle = 'rgba(107, 225, 238, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY + 2);
    ctx.lineTo(FIELD.width, FIELD.groundY + 2);
    ctx.stroke();

    // Perspective tiles converge on the centre of the arena.
    ctx.strokeStyle = 'rgba(91, 140, 154, 0.18)';
    ctx.lineWidth = 1.5;
    for (let i = -8; i <= 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(640 + i * 18, FIELD.groundY + 3);
      ctx.lineTo(640 + i * 152, FIELD.height);
      ctx.stroke();
    }
    for (let i = 1; i <= 3; i += 1) {
      const y = FIELD.groundY + i * i * 9;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }

    // A forge sigil under the fighters, with a slow pulse tied to the match clock.
    const pulse = 0.12 + Math.sin(state.elapsed * 1.8) * 0.04;
    ctx.strokeStyle = `rgba(255, 171, 82, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(640, FIELD.groundY + 26, 190, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Two iron posts with hanging lanterns frame the duel.
    for (const x of [96, 1184]) {
      ctx.fillStyle = '#111d2a';
      ctx.fillRect(x - 8, 168, 16, FIELD.groundY - 168);
      ctx.fillStyle = '#2c4351';
      ctx.fillRect(x - 13, 160, 26, 12);
      ctx.strokeStyle = '#4c6c78';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 172);
      ctx.lineTo(x, 200);
      ctx.stroke();
      const light = ctx.createRadialGradient(x, 218, 3, x, 218, 64);
      light.addColorStop(0, 'rgba(255, 195, 111, 0.55)');
      light.addColorStop(1, 'rgba(255, 195, 111, 0)');
      ctx.fillStyle = light;
      ctx.fillRect(x - 70, 148, 140, 140);
      ctx.fillStyle = PALETTE.lantern;
      ctx.beginPath();
      ctx.arc(x, 218, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    const shade = ctx.createLinearGradient(0, FIELD.groundY - 40, 0, FIELD.height);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shade.addColorStop(1, 'rgba(2, 6, 12, 0.72)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, FIELD.groundY - 40, FIELD.width, FIELD.height - FIELD.groundY + 40);
  }

  function drawProjectiles(state) {
    for (let i = 0; i < state.projectiles.length; i += 1) {
      const bolt = state.projectiles[i];
      const direction = Math.sign(bolt.vx);
      const color = bolt.owner === 0 ? PALETTE.amber : PALETTE.cyan;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let tail = 3; tail >= 1; tail -= 1) {
        ctx.globalAlpha = 0.16 * (4 - tail);
        ctx.strokeStyle = color;
        ctx.lineWidth = 4 + tail * 3;
        ctx.beginPath();
        ctx.moveTo(bolt.x - direction * tail * 26, bolt.y);
        ctx.lineTo(bolt.x + direction * 6, bolt.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.translate(bolt.x, bolt.y);
      ctx.rotate(direction === 1 ? 0 : Math.PI);
      polygon(ctx, [[-18, -7], [24, 0], [-18, 7]], color);
      polygon(ctx, [[-4, -3], [16, 0], [-4, 3]], PALETTE.white);
      ctx.restore();
    }
  }

  /** Paint one complete frame of the match state. */
  function draw(match) {
    const state = match.state;
    const time = state.elapsed;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawSky(state);
    ctx.save();
    ctx.translate(state.effects.shakeX, state.effects.shakeY);
    drawFloor(state);
    if (state.screen === SCREEN.TITLE) {
      drawFighter(ctx, state.fighters[0], time, { x: 160, y: 622, scale: 1.32, facing: 1 });
      drawFighter(ctx, state.fighters[1], time, { x: 1120, y: 622, scale: 1.32, facing: -1 });
    } else {
      drawFighter(ctx, state.fighters[0], time);
      drawFighter(ctx, state.fighters[1], time);
      drawProjectiles(state);
      state.effects.draw(ctx);
    }
    ctx.restore();

    if (state.effects.flash > 0) {
      ctx.globalAlpha = Math.min(0.16, state.effects.flash * 0.35);
      ctx.fillStyle = state.effects.flashColor;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
    }

    if (state.screen !== SCREEN.TITLE) drawHud(ctx, state);
    drawScreen(ctx, state);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
