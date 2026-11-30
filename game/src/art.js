// Original fighter art, built only from canvas primitives: polygons, lines, circles and gradients.
// BRAM is a compact furnace-armoured brawler with spiked fists; VESPER is a tall hooded piker with
// a flowing cloak. Their silhouettes, palettes and weapons are deliberately unrelated.

import { PALETTE } from './config.js';

function polygon(ctx, points, fill, stroke, width = 2) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  if (fill !== null) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke !== null) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, radius, fill, stroke, width = 2) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  if (fill !== null) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke !== null) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

/** Reduce the fighter's state and clock to a few pose numbers shared by both drawings. */
function fighterPose(fighter, time) {
  const pose = {
    crouch: fighter.crouching ? 1 : 0,
    lean: 0,
    arm: 0,
    guard: 0,
    swing: Math.sin(fighter.walkPhase) * (fighter.state === 'walk' ? 1 : 0.12),
    rise: false,
    cast: false,
    low: false,
    ko: 0,
    victory: fighter.victory ? 1 : 0,
    air: fighter.airborne ? 1 : 0,
  };
  if (fighter.state === 'attack' && fighter.attack !== null) {
    const move = fighter.attack.move;
    const elapsed = fighter.attack.elapsed;
    if (elapsed < move.startup) pose.arm = -0.28 * (elapsed / Math.max(0.001, move.startup));
    else if (elapsed < move.startup + move.active) pose.arm = 1;
    else pose.arm = Math.max(0, 1 - (elapsed - move.startup - move.active) / Math.max(0.001, move.recovery));
    pose.low = move.key.startsWith('low');
    pose.rise = move.rise !== undefined;
    pose.cast = move.projectile !== undefined;
  } else if (fighter.state === 'hitstun') {
    pose.lean = -0.9;
  } else if (fighter.state === 'blockstun' || fighter.blocking) {
    pose.guard = 1;
  } else if (fighter.state === 'dash') {
    pose.lean = 0.55;
  }
  if (fighter.state === 'ko') pose.ko = Math.min(1, fighter.stateTime / 0.5);
  pose.bob = Math.sin(time * 2.2 + (fighter.id === 'bram' ? 0 : 1.6)) * 2;
  return pose;
}

function drawGroundShadow(ctx, width) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, width, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBram(ctx, fighter, pose, time) {
  const p = PALETTE;
  const hip = -64 + pose.crouch * 17 + pose.bob * 0.3;
  const swing = pose.swing;
  const outline = '#1b1014';

  // Cape and back leg first, so the armour reads in front.
  polygon(ctx, [
    [-28, hip - 50], [-48 - Math.sin(time * 3) * 5, hip - 18], [-42, hip + 6], [-18, hip - 8],
  ], fighter.stats.cloth, outline, 3);
  limb(ctx, -14, hip, -18 + swing * 11, hip + 30, 17, '#392028');
  polygon(ctx, [
    [-30 + swing * 11, hip + 31], [-6 + swing * 11, hip + 31], [-4 + swing * 11, hip + 4], [-28 + swing * 11, hip + 4],
  ], '#5d362b', outline, 3);

  // Front leg.
  limb(ctx, 15, hip, 19 - swing * 11, hip + 29, 18, '#4a2a28');
  polygon(ctx, [
    [6 - swing * 11, hip + 30], [34 - swing * 11, hip + 30], [37 - swing * 11, hip + 5], [10 - swing * 11, hip + 5],
  ], fighter.stats.armour, outline, 3);
  ctx.fillStyle = p.amberDeep;
  ctx.fillRect(6 - swing * 11, hip + 29, 28, 4);

  // Torso, belt and chest emblem.
  polygon(ctx, [
    [-31, hip + 2], [31, hip + 2], [37, hip - 40], [24, hip - 60], [-24, hip - 60], [-37, hip - 40],
  ], fighter.stats.armour, outline, 4);
  polygon(ctx, [
    [-23, hip - 56], [22, hip - 56], [17, hip - 30], [-17, hip - 30],
  ], fighter.stats.armourLight, outline, 2);
  polygon(ctx, [[0, hip - 53], [12, hip - 42], [0, hip - 31], [-12, hip - 42]], p.amber, '#6d2b18', 2);
  ctx.fillStyle = '#2a171a';
  ctx.fillRect(-31, hip - 4, 62, 9);
  ctx.fillStyle = p.amber;
  ctx.fillRect(-5, hip - 4, 10, 9);

  // Back arm.
  limb(ctx, -29, hip - 50, -41 - swing * 6, hip - 24, 14, '#4d2a25');
  circle(ctx, -42 - swing * 6, hip - 22, 10, fighter.stats.dark, outline, 2);

  // Shoulder plates.
  polygon(ctx, [[-39, hip - 52], [-16, hip - 62], [-12, hip - 40], [-36, hip - 32]], '#a65331', outline, 3);
  polygon(ctx, [[39, hip - 52], [16, hip - 62], [12, hip - 40], [36, hip - 32]], '#b86237', outline, 3);
  polygon(ctx, [[-37, hip - 50], [-20, hip - 57], [-25, hip - 44]], fighter.stats.light, null);
  polygon(ctx, [[37, hip - 50], [20, hip - 57], [25, hip - 44]], fighter.stats.light, null);

  // Head, visor and furnace crest.
  circle(ctx, 0, hip - 80, 18, '#3a2225', outline, 3);
  polygon(ctx, [[-20, hip - 87], [20, hip - 87], [15, hip - 72], [-15, hip - 72]], '#5e3027', outline, 2);
  ctx.fillStyle = p.amber;
  ctx.fillRect(-13, hip - 82, 26, 6);
  ctx.fillStyle = p.cream;
  ctx.fillRect(-9, hip - 81, 7, 3);
  polygon(ctx, [[-6, hip - 97], [0, hip - 116 + Math.sin(time * 6) * 2], [6, hip - 97]], p.amberDeep, outline, 2);

  // Front arm: guard, jab, sweep or rising uppercut.
  let fistX = 29;
  let fistY = hip - 38;
  if (pose.rise && pose.arm > 0.1) {
    fistX = 22 + pose.arm * 12;
    fistY = hip - 82 - pose.arm * 48;
  } else if (pose.guard > 0) {
    fistX = 22;
    fistY = hip - 54;
  } else if (pose.cast || pose.arm > 0) {
    fistX = 30 + Math.max(0, pose.arm) * 62;
    fistY = hip - 44 + (pose.low ? 32 : 0);
  } else if (pose.arm < 0) {
    fistX = 20;
    fistY = hip - 26;
  }
  limb(ctx, 30, hip - 49, 34 + (fistX - 30) * 0.4, hip - 28, 15, '#63382b');
  limb(ctx, 34 + (fistX - 30) * 0.4, hip - 28, fistX, fistY, 14, fighter.stats.armour);
  circle(ctx, fistX, fistY, 12, '#b46236', outline, 3);
  for (let i = -1; i <= 1; i += 1) {
    polygon(ctx, [
      [fistX + 8, fistY + i * 6 - 3], [fistX + 18, fistY + i * 6], [fistX + 8, fistY + i * 6 + 3],
    ], p.cream, outline, 1);
  }
  if (pose.rise && pose.arm > 0.1) {
    ctx.globalAlpha = 0.45 * pose.arm;
    polygon(ctx, [[fistX - 20, fistY + 20], [fistX, fistY - 34], [fistX + 20, fistY + 20]], p.ember, null);
    ctx.globalAlpha = 1;
  }
  if (fighter.flash > 0) {
    ctx.globalAlpha = Math.min(0.85, fighter.flash * 4);
    polygon(ctx, [[-31, hip + 2], [31, hip + 2], [37, hip - 40], [24, hip - 60], [-24, hip - 60], [-37, hip - 40]], '#ffffff', null);
    ctx.globalAlpha = 1;
  }
}

function drawVesper(ctx, fighter, pose, time) {
  const p = PALETTE;
  const hip = -68 + pose.crouch * 18 + pose.bob * 0.3;
  const swing = pose.swing;
  const outline = '#111827';

  // Trailing scarf and cloak silhouette.
  const wave = Math.sin(time * 3.1) * 6;
  polygon(ctx, [
    [-12, hip - 72], [-24, hip - 76], [-50 - wave, hip - 62], [-38 - wave * 0.6, hip - 52], [-22, hip - 56],
  ], fighter.stats.cloth, outline, 2);
  polygon(ctx, [
    [-17, hip - 62], [17, hip - 62], [27, hip + 5], [-31 - wave * 0.5, hip + 4],
  ], fighter.stats.cloth, outline, 3);
  polygon(ctx, [
    [-10, hip - 60], [9, hip - 60], [15, hip - 8], [-17 - wave * 0.3, hip - 8],
  ], '#443c73', null);

  // Legs: narrow greaves and pointed boots.
  limb(ctx, -10, hip, -13 + swing * 13, hip + 32, 12, '#2c3654');
  polygon(ctx, [[-20 + swing * 13, hip + 46], [-7 + swing * 13, hip + 46], [-8 + swing * 13, hip + 29], [-20 + swing * 13, hip + 29]], fighter.stats.armour, outline, 2);
  limb(ctx, 10, hip, 14 - swing * 13, hip + 32, 12, '#364864');
  polygon(ctx, [[6 - swing * 13, hip + 46], [20 - swing * 13, hip + 46], [21 - swing * 13, hip + 29], [7 - swing * 13, hip + 29]], '#4f7690', outline, 2);
  ctx.fillStyle = p.cyan;
  ctx.fillRect(-7 + swing * 13, hip + 43, 14, 3);

  // Torso and collar.
  polygon(ctx, [
    [-16, hip], [16, hip], [13, hip - 58], [-13, hip - 58],
  ], fighter.stats.armour, outline, 3);
  polygon(ctx, [[-13, hip - 56], [13, hip - 56], [8, hip - 36], [-8, hip - 36]], fighter.stats.armourLight, outline, 2);
  polygon(ctx, [[-17, hip - 58], [0, hip - 68], [17, hip - 58], [0, hip - 49]], '#5f568f', outline, 2);
  circle(ctx, 0, hip - 36, 5, p.cyan, null);

  // Hood and the two bright eyes in its shadow.
  polygon(ctx, [
    [-19, hip - 60], [19, hip - 60], [16, hip - 82], [8, hip - 93], [-8, hip - 93], [-16, hip - 82],
  ], '#272a4d', outline, 3);
  circle(ctx, 0, hip - 77, 14, '#191c34', outline, 2);
  ctx.fillStyle = p.cyan;
  ctx.fillRect(-10, hip - 79, 7, 3);
  ctx.fillRect(3, hip - 79, 7, 3);
  polygon(ctx, [[-9, hip - 91], [0, hip - 103], [9, hip - 91]], fighter.stats.armourLight, outline, 2);

  // Back arm and pike. The pike is a long, readable line with a glowing spearhead.
  limb(ctx, -14, hip - 50, -22, hip - 22, 9, '#34405f');
  let handX = 16;
  let handY = hip - 44;
  let tipX = 94;
  let tipY = hip - 92;
  if (pose.guard > 0) {
    handX = 24;
    handY = hip - 55;
    tipX = 84;
    tipY = hip - 70;
  } else if (pose.cast) {
    handX = 34 + pose.arm * 22;
    handY = hip - 50;
    tipX = 70 + pose.arm * 40;
    tipY = hip - 62;
  } else if (pose.arm > 0) {
    handX = 22 + pose.arm * 30;
    handY = hip - 48 + (pose.low ? 34 : 0);
    tipX = 72 + pose.arm * 96;
    tipY = handY + (pose.low ? 2 : -8);
  } else if (pose.arm < 0) {
    handX = 8;
    handY = hip - 30;
    tipX = 70;
    tipY = hip - 108;
  }
  limb(ctx, 14, hip - 50, handX, handY, 10, '#425673');
  ctx.globalAlpha = 0.9;
  limb(ctx, handX - 34, handY + 18, tipX, tipY, 5, '#7a6449');
  limb(ctx, handX - 30, handY + 16, tipX - 8, tipY + 2, 1.5, p.cream);
  ctx.globalAlpha = 1;
  const angle = Math.atan2(tipY - (handY + 18), tipX - (handX - 34));
  ctx.save();
  ctx.translate(tipX, tipY);
  ctx.rotate(angle);
  polygon(ctx, [[-6, -8], [26, 0], [-6, 8]], p.cyan, '#d8fbff', 2);
  polygon(ctx, [[-2, -4], [16, 0], [-2, 4]], '#f2ffff', null);
  ctx.restore();
  circle(ctx, handX, handY, 7, '#557492', outline, 2);

  if (pose.cast && pose.arm > 0) {
    ctx.globalAlpha = 0.5 * pose.arm;
    circle(ctx, tipX - 10, tipY, 30, p.cyan, null);
    ctx.globalAlpha = 1;
  }
  if (fighter.flash > 0) {
    ctx.globalAlpha = Math.min(0.85, fighter.flash * 4);
    polygon(ctx, [[-16, hip], [16, hip], [13, hip - 58], [-13, hip - 58]], '#ffffff', null);
    ctx.globalAlpha = 1;
  }
}

/**
 * Draw one fighter. `options` can override position, scale and alpha for the title and winner
 * screens; the fight itself uses the fighter's simulated coordinates.
 */
export function drawFighter(ctx, fighter, time, options = {}) {
  const x = options.x ?? fighter.x;
  const y = options.y ?? fighter.y;
  const scale = options.scale ?? 1;
  const pose = options.pose ?? fighterPose(fighter, time);
  ctx.save();
  ctx.globalAlpha = options.alpha ?? 1;
  ctx.translate(x, y);
  if (pose.ko > 0) {
    ctx.translate(0, -34);
    ctx.rotate(pose.ko * -1.28);
    ctx.translate(0, 34);
    ctx.translate(pose.ko * 28, pose.ko * 16);
  }
  if (pose.victory > 0) {
    ctx.translate(0, Math.sin(time * 4) * 4 - 3);
  }
  ctx.translate(0, pose.crouch * 12);
  ctx.rotate(pose.lean * 0.07);
  ctx.scale((options.facing ?? fighter.facing) * scale, scale);
  drawGroundShadow(ctx, fighter.id === 'bram' ? 42 : 32);
  if (fighter.id === 'bram') drawBram(ctx, fighter, pose, time);
  else drawVesper(ctx, fighter, pose, time);
  ctx.restore();
}

/** A translucent silhouette for the dimmed loser on the winner screen. */
export function drawFighterSilhouette(ctx, fighter, time, options) {
  ctx.save();
  ctx.globalAlpha = 0.28;
  drawFighter(ctx, fighter, time, options);
  ctx.restore();
}

export { polygon, limb, circle };
