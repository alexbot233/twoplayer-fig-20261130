// The fighting HUD: two health bars with fading damage trail, meters, best-of-three round pips,
// the 60-second clock and combo counters. It reads match state and never changes it.

import { FIELD, FONT, METER_MAX, PALETTE, ROUNDS_TO_WIN } from './config.js';

function label(ctx, value, x, y, size, color, align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function bar(ctx, x, y, width, height, fraction, lag, color, mirrored) {
  ctx.fillStyle = 'rgba(4, 9, 16, 0.92)';
  ctx.fillRect(x - 3, y - 3, width + 6, height + 6);
  ctx.strokeStyle = 'rgba(150, 184, 198, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 3, y - 3, width + 6, height + 6);

  const lagWidth = Math.max(0, Math.min(width, width * lag));
  ctx.fillStyle = 'rgba(255, 236, 210, 0.65)';
  if (mirrored) ctx.fillRect(x + width - lagWidth, y, lagWidth, height);
  else ctx.fillRect(x, y, lagWidth, height);

  const fillWidth = Math.max(0, Math.min(width, width * fraction));
  const gradient = ctx.createLinearGradient(x, y, x + width, y);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, mirrored ? color : PALETTE.cream);
  ctx.fillStyle = gradient;
  if (mirrored) ctx.fillRect(x + width - fillWidth, y, fillWidth, height);
  else ctx.fillRect(x, y, fillWidth, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i += 1) {
    const mark = x + (width * i) / 10;
    ctx.beginPath();
    ctx.moveTo(mark, y + 2);
    ctx.lineTo(mark, y + height - 2);
    ctx.stroke();
  }
}

function meterBar(ctx, x, y, width, fraction, color, mirrored) {
  ctx.fillStyle = 'rgba(4, 9, 16, 0.85)';
  ctx.fillRect(x - 2, y - 2, width + 4, 16);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.fillRect(x, y, width, 12);
  const fill = width * fraction;
  ctx.fillStyle = color;
  if (fraction >= 0.5) {
    ctx.shadowBlur = 12;
    ctx.shadowColor = color;
  }
  if (mirrored) ctx.fillRect(x + width - fill, y, fill, 12);
  else ctx.fillRect(x, y, fill, 12);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(180, 210, 220, 0.4)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i += 1) {
    const mark = x + (width * i) / 5;
    ctx.beginPath();
    ctx.moveTo(mark, y);
    ctx.lineTo(mark, y + 12);
    ctx.stroke();
  }
}

function pips(ctx, x, y, wins, color, mirrored) {
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    const cx = x + (mirrored ? -i * 22 : i * 22);
    ctx.beginPath();
    ctx.moveTo(cx, y - 7);
    ctx.lineTo(cx + 7, y);
    ctx.lineTo(cx, y + 7);
    ctx.lineTo(cx - 7, y);
    ctx.closePath();
    ctx.fillStyle = i < wins ? color : 'rgba(255, 255, 255, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 240, 245, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

/** Draw the whole HUD over the arena. */
export function drawHud(ctx, state) {
  const [p1, p2] = state.fighters;

  ctx.fillStyle = 'rgba(5, 11, 19, 0.82)';
  ctx.fillRect(0, 0, FIELD.width, 124);
  ctx.fillStyle = 'rgba(107, 225, 238, 0.20)';
  ctx.fillRect(0, 122, FIELD.width, 2);

  label(ctx, p1.stats.name, 40, 28, 26, PALETTE.text);
  label(ctx, p1.stats.epithet, 178, 30, 13, PALETTE.amber);
  pips(ctx, 40, 100, state.wins[0], PALETTE.amber, false);
  bar(ctx, 40, 46, 500, 28, p1.health / p1.stats.maxHealth, p1.healthLag / p1.stats.maxHealth, '#d66b31', false);
  meterBar(ctx, 40, 84, 340, p1.meter / METER_MAX, PALETTE.amber, false);
  label(ctx, `METER ${Math.floor(p1.meter)}`, 394, 90, 12, PALETTE.muted, 'left', '600');

  label(ctx, p2.stats.name, 1240, 28, 26, PALETTE.text, 'right');
  label(ctx, p2.stats.epithet, 1102, 30, 13, PALETTE.cyan, 'right');
  pips(ctx, 1240, 100, state.wins[1], PALETTE.cyan, true);
  bar(ctx, 740, 46, 500, 28, p2.health / p2.stats.maxHealth, p2.healthLag / p2.stats.maxHealth, '#3f9fbd', true);
  meterBar(ctx, 900, 84, 340, p2.meter / METER_MAX, PALETTE.cyan, true);
  label(ctx, `METER ${Math.floor(p2.meter)}`, 886, 90, 12, PALETTE.muted, 'right', '600');

  // Clock: a dark medallion between the two bars.
  ctx.fillStyle = '#0a1420';
  ctx.beginPath();
  ctx.arc(640, 72, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = state.timer <= 10 ? '#ff6d4a' : PALETTE.amber;
  ctx.lineWidth = 3;
  ctx.stroke();
  label(ctx, String(Math.ceil(state.timer)).padStart(2, '0'), 640, 68,
    40, state.timer <= 10 ? '#ff8b6a' : PALETTE.text, 'center', '800');
  label(ctx, 'SECONDS', 640, 98, 10, PALETTE.muted, 'center', '600');

  if (p1.combo >= 2) label(ctx, `${p1.combo} HIT COMBO`, 320, 184, 22, PALETTE.amber, 'center', '800');
  if (p2.combo >= 2) label(ctx, `${p2.combo} HIT COMBO`, 960, 184, 22, PALETTE.cyan, 'center', '800');
}
