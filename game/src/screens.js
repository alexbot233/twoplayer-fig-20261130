// Screens and overlays: title with both control maps, round intro, KO freeze, round result and the
// winner screen with rematch prompt. These are drawn over the arena and HUD, never simulated.

import { FIELD, FONT, PALETTE, ROUNDS_TO_WIN, ROUND_BANNER_TIME } from './config.js';
import { drawFighter } from './art.js';
import { SCREEN } from './rounds.js';

function text(ctx, value, x, y, size, color, align = 'center', weight = '700', blur = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  if (blur > 0) {
    ctx.shadowBlur = blur;
    ctx.shadowColor = color;
  }
  ctx.fillText(value, x, y);
  ctx.shadowBlur = 0;
}

function strokedText(ctx, value, x, y, size, fill, edge, align = 'center') {
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(5, size * 0.11);
  ctx.strokeStyle = edge;
  ctx.strokeText(value, x, y);
  ctx.shadowBlur = 22;
  ctx.shadowColor = fill;
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y);
  ctx.shadowBlur = 0;
}

/** Callout copy: a heavy dark edge and a short glow keep it readable over fighters and sparks. */
function outlinedText(ctx, value, x, y, size, fill, edge = 'rgba(3, 8, 15, 0.98)') {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, size * 0.26);
  ctx.strokeStyle = edge;
  ctx.strokeText(value, x, y);
  ctx.fillStyle = fill;
  ctx.shadowBlur = 7;
  ctx.shadowColor = edge;
  ctx.fillText(value, x, y);
  ctx.shadowBlur = 0;
}

function panel(ctx, x, y, width, height, accent) {
  ctx.fillStyle = 'rgba(7, 15, 25, 0.90)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.fillRect(x + 18, y, 92, 3);
}

function divider(ctx, y) {
  ctx.strokeStyle = 'rgba(255, 208, 150, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(420, y);
  ctx.lineTo(860, y);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  for (const x of [420, 860]) {
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 5, y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(3, 8, 15, 0.52)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  text(ctx, 'A TWO-PLAYER DUEL OF STEEL AND SHADOW', 640, 52, 15, PALETTE.muted, 'center', '600');
  strokedText(ctx, 'IRON', 640, 148, 112, PALETTE.amber, '#26131a');
  strokedText(ctx, '& VEIL', 640, 244, 86, PALETTE.cyan, '#101d2c');
  divider(ctx, 299);
  text(ctx, 'TWO FIGHTERS  ·  ONE KEYBOARD  ·  FIRST TO 2 ROUNDS', 640, 322, 16, PALETTE.cream, 'center', '600');

  panel(ctx, 270, 354, 354, 196, PALETTE.amber);
  panel(ctx, 656, 354, 354, 196, PALETTE.cyan);
  text(ctx, 'P1  ·  BRAM', 288, 384, 22, PALETTE.amber, 'left', '800');
  text(ctx, 'P2  ·  VESPER', 674, 384, 22, PALETTE.cyan, 'left', '800');

  const lines1 = [
    'A / D   move      W   jump      S   crouch',
    'F   light        G   heavy      H   special',
    'Hold back to guard · double-tap to dash',
    'Special costs 50 meter · meter fills on hits',
  ];
  const lines2 = [
    '← / →   move     ↑   jump      ↓   crouch',
    'K   light        L   heavy      ;   special',
    'Numpad 1 / 2 / 3 also attack',
    'Stand guards high · crouch guards low',
  ];
  for (let i = 0; i < lines1.length; i += 1) {
    text(ctx, lines1[i], 288, 422 + i * 31, 14, i === 2 ? PALETTE.cream : PALETTE.muted, 'left', '600');
    text(ctx, lines2[i], 674, 422 + i * 31, 14, i === 2 ? PALETTE.cream : PALETTE.muted, 'left', '600');
  }

  const pulse = 0.7 + Math.sin(state.elapsed * 3) * 0.3;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR SPACE TO DUEL', 640, 600, 28, PALETTE.cream, 'center', '800', 12);
  ctx.globalAlpha = 1;
  text(ctx, 'P  pause     M  mute     R  rematch', 640, 654, 13, PALETTE.muted, 'center', '600');
}

function drawIntro(ctx, state) {
  const t = state.stateTime;
  ctx.fillStyle = 'rgba(3, 8, 15, 0.32)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = 'rgba(3, 8, 15, 0.72)';
  ctx.fillRect(0, 128, FIELD.width, 88);
  ctx.fillRect(0, 520, FIELD.width, 80);
  text(ctx, `${state.fighters[0].stats.name}   VS   ${state.fighters[1].stats.name}`, 640, 172, 22, PALETTE.cream, 'center', '700', 8);
  if (t < 0.95) {
    const alpha = Math.min(1, t * 4);
    ctx.globalAlpha = alpha;
    strokedText(ctx, `ROUND ${state.round}`, 640, 352, 88, PALETTE.amber, '#26131a');
    ctx.globalAlpha = 1;
  } else {
    const scale = 1 + Math.max(0, 0.18 - (t - 0.95) * 0.7);
    ctx.save();
    ctx.translate(640, 350);
    ctx.scale(scale, scale);
    strokedText(ctx, 'FIGHT!', 0, 0, 104, PALETTE.cyan, '#101d2c');
    ctx.restore();
  }
  text(ctx, '60 SECONDS  ·  BLOCK, SPACE AND PUNISH', 640, 560, 14, PALETTE.muted, 'center', '600');
}

/**
 * The bell carries a small ROUND n / FIGHT! plate into the first second of live play. It reads from
 * the match clock only, so a seeded shot paints the same banner on every run.
 */
function drawRoundBanner(ctx, state) {
  const t = state.stateTime;
  if (t < 0 || t >= ROUND_BANNER_TIME) return;
  const fade = Math.min(1, (ROUND_BANNER_TIME - t) / 0.3);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = 'rgba(5, 12, 21, 0.80)';
  ctx.beginPath();
  ctx.roundRect(474, 140, 332, 96, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 171, 82, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(474, 140, 332, 3);
  text(ctx, `ROUND ${state.round}`, 640, 165, 17, PALETTE.cream, 'center', '700');
  strokedText(ctx, 'FIGHT!', 640, 207, 44, PALETTE.cyan, '#101d2c');
  ctx.restore();
}

function drawKO(ctx, state) {
  const vignette = ctx.createRadialGradient(640, 360, 120, 640, 360, 720);
  vignette.addColorStop(0, 'rgba(3, 7, 14, 0.08)');
  vignette.addColorStop(1, 'rgba(3, 7, 14, 0.80)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Radial impact lines sit behind the word. The K.O. is a little higher than before so the
  // callout below it can clear the fighters' heads instead of crossing their bodies.
  ctx.save();
  ctx.translate(640, 300);
  ctx.rotate(-0.10);
  ctx.strokeStyle = 'rgba(255, 208, 150, 0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * 150, Math.sin(angle) * 92);
    ctx.lineTo(Math.cos(angle) * 320, Math.sin(angle) * 172);
    ctx.stroke();
  }
  strokedText(ctx, 'K.O.', 0, 0, 148, PALETTE.cream, PALETTE.amberDeep);
  ctx.restore();

  // One dark plate + outlined type keeps the result and final-blow callout legible at a glance.
  ctx.fillStyle = 'rgba(3, 8, 15, 0.62)';
  ctx.beginPath();
  ctx.roundRect(408, 370, 464, 66, 8);
  ctx.fill();
  const winner = state.roundWinner >= 0 ? state.fighters[state.roundWinner].stats.name : null;
  outlinedText(ctx, winner === null ? 'A DRAW — THE ROUND REPLAYS' : `${winner} TAKES THE ROUND`,
    640, 390, 23, PALETTE.text);
  outlinedText(ctx, state.reason === 'TIME' ? 'TIME UP' : 'FINAL BLOW', 640, 420, 14, PALETTE.cream);
}

function drawResult(ctx, state) {
  ctx.fillStyle = 'rgba(3, 8, 15, 0.58)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 390, 210, 500, 260, PALETTE.amber);
  const winner = state.roundWinner >= 0 ? state.fighters[state.roundWinner].stats.name : 'DRAW';
  text(ctx, `ROUND ${state.round}`, 640, 252, 20, PALETTE.muted, 'center', '600');
  strokedText(ctx, winner, 640, 318, 54, PALETTE.cream, '#4a2a20');
  text(ctx, 'ROUND SCORE', 640, 372, 13, PALETTE.muted, 'center', '600');
  text(ctx, `${state.wins[0]}  —  ${state.wins[1]}`, 640, 410, 40, PALETTE.amber, 'center', '800', 8);
  text(ctx, state.roundWinner >= 0 && state.wins[state.roundWinner] >= ROUNDS_TO_WIN
    ? 'DUEL DECIDED' : 'THE DUEL CONTINUES', 640, 632, 18, PALETTE.cream, 'center', '700', 6);
}

function drawMatchOver(ctx, state) {
  const winner = state.matchWinner;
  const winnerFighter = state.fighters[winner];
  const loserFighter = state.fighters[1 - winner];
  ctx.fillStyle = 'rgba(3, 8, 15, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Rays of light behind the champion.
  ctx.save();
  ctx.translate(640, 540);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 13; i += 1) {
    const angle = -Math.PI * 0.92 + (i / 12) * Math.PI * 0.84;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 171, 82, 0.08)' : 'rgba(107, 225, 238, 0.06)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * 620 - 22, Math.sin(angle) * 620);
    ctx.lineTo(Math.cos(angle) * 620 + 22, Math.sin(angle) * 620);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const halo = ctx.createRadialGradient(640, 460, 20, 640, 460, 260);
  halo.addColorStop(0, winner === 0 ? 'rgba(255, 171, 82, 0.32)' : 'rgba(107, 225, 238, 0.30)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(340, 190, 600, 540);

  drawFighter(ctx, loserFighter, state.elapsed, { x: 1080, y: 628, scale: 1.05, alpha: 0.30, facing: -1 });
  drawFighter(ctx, winnerFighter, state.elapsed, {
    x: 624, y: 646, scale: 1.82, facing: 1,
    pose: {
      crouch: 0, lean: 0, arm: 0.35, guard: 0, swing: Math.sin(state.elapsed * 4) * 0.3,
      rise: false, cast: winnerFighter.id === 'vesper', low: false, ko: 0,
      victory: 1, air: 0, bob: Math.sin(state.elapsed * 2) * 2,
    },
  });

  ctx.fillStyle = 'rgba(4, 10, 18, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, 142);
  text(ctx, 'DUEL COMPLETE', 640, 38, 14, PALETTE.muted, 'center', '600');
  strokedText(ctx, `${winnerFighter.stats.name} WINS`, 640, 92, 64,
    winner === 0 ? PALETTE.amber : PALETTE.cyan, '#111827');
  text(ctx, `MATCH SCORE  ${state.wins[0]} — ${state.wins[1]}`, 640, 154, 18, PALETTE.cream, 'center', '700');

  ctx.fillStyle = 'rgba(4, 10, 18, 0.82)';
  ctx.fillRect(0, 666, FIELD.width, 54);
  const pulse = 0.7 + Math.sin(state.elapsed * 3.4) * 0.3;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR ENTER FOR A REMATCH', 640, 694, 24, PALETTE.cream, 'center', '800', 10);
  ctx.globalAlpha = 1;
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(3, 8, 15, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 420, 244, 440, 216, PALETTE.cyan);
  strokedText(ctx, 'PAUSED', 640, 312, 56, PALETTE.cream, '#101d2c');
  text(ctx, 'P  resume    M  sound', 640, 382, 18, PALETTE.muted, 'center', '600');
  text(ctx, 'Back to guard · down+back for low guard', 640, 418, 14, PALETTE.amber, 'center', '600');
}

/** The screen overlay for the current match state, with pause drawn last. */
export function drawScreen(ctx, state) {
  switch (state.screen) {
    case SCREEN.TITLE: drawTitle(ctx, state); break;
    case SCREEN.INTRO: drawIntro(ctx, state); break;
    case SCREEN.FIGHT: drawRoundBanner(ctx, state); break;
    case SCREEN.KO: drawKO(ctx, state); break;
    case SCREEN.RESULT: drawResult(ctx, state); break;
    case SCREEN.MATCH_OVER: drawMatchOver(ctx, state); break;
    default: break;
  }
  if (state.paused) drawPause(ctx);
}
