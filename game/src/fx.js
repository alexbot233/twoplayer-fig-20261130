// Impact effects: seeded sparks, rings, dust, screen shake and a brief colour flash. Effects are
// visual only — combat decides what happened and asks this module to show it.

import { range } from './random.js';

export function createEffects(random) {
  const particles = [];
  let shake = 0;
  let shakeX = 0;
  let shakeY = 0;
  let flash = 0;
  let flashColor = '#ffffff';

  function add(kind, x, y, vx, vy, life, size, color) {
    particles.push({ kind, x, y, vx, vy, life, maxLife: life, size, color });
  }

  function spawnHit(x, y, power, color, strength) {
    const count = power === 'special' ? 34 : power === 'heavy' ? 26 : 12;
    for (let i = 0; i < count; i += 1) {
      const angle = range(random, 0, Math.PI * 2);
      const speed = range(random, 130, power === 'light' ? 300 : 540);
      add('spark', x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
        range(random, 0.16, 0.46), range(random, 2.5, power === 'light' ? 5 : 7), i % 3 === 0 ? '#fff4d8' : color);
    }
    add('glow', x, y, 0, 0, power === 'light' ? 0.14 : 0.24, power === 'light' ? 30 : 64, color);
    add('ring', x, y, 0, 0, 0.26, power === 'light' ? 26 : 52, '#fff0cf');
    if (power !== 'light') add('glow', x, y, 0, 0, 0.12, 22, '#fff6dd');
    if (power !== 'light') {
      for (let i = 0; i < 7; i += 1) {
        add('dust', x + range(random, -18, 18), y + range(random, -10, 18),
          range(random, -90, 90), range(random, -130, -20), range(random, 0.3, 0.7),
          range(random, 7, 18), '#6f8290');
      }
    }
    shake = Math.max(shake, strength);
    flash = Math.max(flash, power === 'light' ? 0.12 : 0.26);
    flashColor = color;
  }

  function spawnBlock(x, y, color) {
    for (let i = 0; i < 13; i += 1) {
      const angle = range(random, -Math.PI * 0.85, Math.PI * 0.15);
      const speed = range(random, 120, 330);
      add('spark', x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
        range(random, 0.12, 0.3), range(random, 2, 4), i % 2 === 0 ? '#e9fbff' : color);
    }
    add('ring', x, y, 0, 0, 0.22, 34, color);
    flash = Math.max(flash, 0.12);
    flashColor = color;
  }

  function spawnDust(x, y) {
    for (let i = 0; i < 6; i += 1) {
      add('dust', x + range(random, -12, 12), y, range(random, -110, 110),
        range(random, -120, -20), range(random, 0.25, 0.55), range(random, 5, 13), '#76909b');
    }
  }

  function spawnTrail(x, y, color) {
    add('spark', x, y, range(random, -70, 70), range(random, -60, 60),
      range(random, 0.14, 0.28), range(random, 2, 5), color);
  }

  function addShake(amount) {
    shake = Math.max(shake, amount);
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles[i] = particles[particles.length - 1];
        particles.pop();
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'dust') {
        p.vx *= Math.exp(-3 * dt);
        p.vy += 420 * dt;
      } else if (p.kind === 'spark') {
        p.vx *= Math.exp(-5 * dt);
        p.vy *= Math.exp(-5 * dt);
        p.vy += 280 * dt;
      }
    }
    shake = Math.max(0, shake - 42 * dt);
    shakeX = (random() * 2 - 1) * shake;
    shakeY = (random() * 2 - 1) * shake * 0.55;
    flash = Math.max(0, flash - dt * 2.4);
  }

  function draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * alpha;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.5 - alpha * 0.5), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'glow') {
        ctx.globalAlpha = alpha * 0.34;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.4 - alpha * 0.4), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha * 0.35;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function reset() {
    particles.length = 0;
    shake = 0;
    shakeX = 0;
    shakeY = 0;
    flash = 0;
  }

  return {
    particles,
    draw,
    update,
    reset,
    spawnHit,
    spawnBlock,
    spawnDust,
    spawnTrail,
    addShake,
    get shakeX() { return shakeX; },
    get shakeY() { return shakeY; },
    get flash() { return flash; },
    get flashColor() { return flashColor; },
  };
}
