// sprites.js — every picture in Not on the Menu is drawn here, procedurally,
// on the canvas: Wattle the turkey, Farmer Hank, the fences, hay, corn,
// knives, ovens and the farmyard-to-kitchen scenery. No image files.
// Each prop is drawn from its left edge x at the ground line, so the world
// code can treat sprites and hitboxes independently.

import { GROUND_Y, VIEW_W } from './config.js';

function ellipse(c, x, y, rx, ry, color, rot = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fill();
}

function circle(c, x, y, r, color) {
  ellipse(c, x, y, r, r, color);
}

function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function poly(c, points, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) c.lineTo(points[i][0], points[i][1]);
  c.closePath();
  c.fill();
}

function line(c, x1, y1, x2, y2, color, width) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

// ---------------------------------------------------------------- turkey
// Drawn facing right, feet at (x + 31, feetY). runPhase drives the legs,
// flapPhase the wing; squash stretches the body on landings and take-offs.
export function drawTurkey(c, x, feetY, o) {
  const cx = x + 31;
  const duck = o.ducking ? 1 : 0;
  const bodyY = feetY - 30 + duck * 12;
  const squashX = 1 + (o.squash || 0) * 0.35 + duck * 0.16;
  const squashY = 1 - (o.squash || 0) * 0.3 - duck * 0.22;
  c.save();
  c.translate(cx, feetY);
  c.scale(squashX, squashY);
  c.translate(-cx, -feetY);

  // Tail fan: five autumn feathers behind the body.
  const fan = [-0.95, -0.5, -0.08, 0.34, 0.72];
  const fanColors = ['#8a4b1d', '#b96a24', '#d98a33', '#b96a24', '#8a4b1d'];
  fan.forEach((rot, i) => {
    ellipse(c, cx - 24, bodyY - 8, 9, 24, fanColors[i], rot);
    ellipse(c, cx - 24, bodyY - 8, 4.5, 17, '#e8a854', rot);
  });

  // Legs: a scissoring run cycle on the ground, tucked in the air.
  const legSwing = o.grounded ? Math.sin(o.runPhase) * 9 : 4;
  line(c, cx - 4, feetY - 12, cx - 4 + legSwing, feetY - 1, '#e07b24', 4);
  line(c, cx + 8, feetY - 12, cx + 8 - legSwing, feetY - 1, '#e07b24', 4);
  line(c, cx - 4 + legSwing, feetY - 1, cx + 3 + legSwing, feetY - 1, '#e07b24', 3);
  line(c, cx + 8 - legSwing, feetY - 1, cx + 15 - legSwing, feetY - 1, '#e07b24', 3);

  // Body and wing.
  ellipse(c, cx, bodyY, 30, 21, '#f3e3c2');
  ellipse(c, cx - 3, bodyY + 4, 26, 16, '#e8d0a4');
  const wingRot = o.grounded ? Math.sin(o.runPhase * 0.5) * 0.08 : Math.sin(o.flapPhase) * 0.75 - 0.25;
  c.save();
  c.translate(cx - 2, bodyY - 2);
  c.rotate(wingRot);
  ellipse(c, 0, 4, 17, 10, '#c98d4e');
  ellipse(c, -2, 3, 11, 6, '#a96f35');
  c.restore();

  // Neck, head, beak and the famous red wattle.
  const headX = cx + 26;
  const headY = bodyY - 16 + duck * 8;
  line(c, cx + 18, bodyY - 8, headX, headY + 4, '#e8d0a4', 9);
  circle(c, headX, headY, 11, '#f7ecd2');
  poly(c, [[headX + 9, headY - 2], [headX + 21, headY + 1], [headX + 9, headY + 5]], '#f39c2c');
  ellipse(c, headX + 6, headY + 8, 4, 7, '#d63c2f', 0.3); // wattle
  circle(c, headX + 4, headY - 3, 2.4, '#26221c');        // eye
  if (o.panic) { // wide eye when Hank is close
    circle(c, headX + 4, headY - 3, 3.6, '#ffffff');
    circle(c, headX + 4, headY - 3, 1.8, '#26221c');
  }
  c.restore();
}

// ---------------------------------------------------------------- farmer
// Drawn facing right, feet at (x + 29, feetY). state: 'chase' | 'search' |
// 'lunge' | 'grab'. In search he shades his eyes and leans; in lunge his
// arms reach; from stage 2 he carries the carving knife.
export function drawFarmer(c, x, feetY, o) {
  const cx = x + 29;
  const searching = o.state === 'search';
  const lunging = o.state === 'lunge' || o.state === 'grab';
  const lean = searching ? 0.1 : lunging ? 0.22 : 0.08;
  c.save();
  c.translate(cx, feetY);
  c.rotate(lean * 0.4);
  c.translate(-cx, -feetY);

  const hipY = feetY - 44;
  const shoulderY = feetY - 76;
  const legSwing = searching ? 2 : Math.sin(o.runPhase) * 11;
  // Legs in denim overalls, big boots.
  line(c, cx - 5, hipY, cx - 5 + legSwing, feetY - 4, '#33549e', 9);
  line(c, cx + 7, hipY, cx + 7 - legSwing, feetY - 4, '#33549e', 9);
  rect(c, cx - 11 + legSwing, feetY - 6, 15, 6, '#4a3220');
  rect(c, cx + 1 - legSwing, feetY - 6, 15, 6, '#4a3220');
  // Torso: red plaid shirt under the overall bib.
  rect(c, cx - 16, shoulderY, 34, hipY - shoulderY + 6, '#b23a2e');
  rect(c, cx - 16, shoulderY + 9, 34, 4, '#8e2a20');
  rect(c, cx - 4, shoulderY, 4, hipY - shoulderY + 6, '#8e2a20');
  rect(c, cx - 11, hipY - 20, 24, 22, '#33549e');
  rect(c, cx - 11, hipY - 20, 24, 4, '#274276');
  circle(c, cx - 5, hipY - 13, 2, '#f2c14e');
  circle(c, cx + 7, hipY - 13, 2, '#f2c14e');

  // Arms: pumping in a chase, reaching in a lunge, shading eyes in search.
  if (searching) {
    line(c, cx + 12, shoulderY + 6, cx + 26, shoulderY - 6, '#b23a2e', 8);
    line(c, cx - 12, shoulderY + 6, cx - 16, hipY - 4, '#b23a2e', 8);
  } else if (lunging) {
    line(c, cx + 14, shoulderY + 6, cx + 34, shoulderY + 12, '#b23a2e', 8);
    line(c, cx - 12, shoulderY + 6, cx + 24, shoulderY + 20, '#b23a2e', 8);
  } else {
    const pump = Math.sin(o.runPhase) * 10;
    line(c, cx + 13, shoulderY + 6, cx + 20 + pump * 0.4, shoulderY + 22 - Math.abs(pump) * 0.4, '#b23a2e', 8);
    line(c, cx - 13, shoulderY + 6, cx - 18 - pump * 0.4, shoulderY + 22 - Math.abs(pump) * 0.4, '#b23a2e', 8);
  }
  // The carving knife, once the kitchen stages begin.
  if (o.holdsKnife && !searching) {
    const kx = lunging ? cx + 36 : cx + 22;
    const ky = lunging ? shoulderY + 12 : shoulderY + 20;
    c.save();
    c.translate(kx, ky);
    c.rotate(lunging ? 0.5 : -0.4 + Math.sin(o.runPhase) * 0.1);
    rect(c, -3, -3, 10, 6, '#5a3a22');
    poly(c, [[7, -4], [30, -1], [7, 3]], '#d9dee6');
    c.restore();
  }

  // Head: sunburnt, one angry eyebrow, straw hat.
  const headY = shoulderY - 13;
  circle(c, cx + 3, headY, 12, '#e8a97e');
  poly(c, [[cx + 12, headY - 2], [cx + 19, headY + 1], [cx + 12, headY + 4]], '#e8a97e');
  line(c, cx + 6, headY - 5, cx + 13, headY - 3, '#3a2a18', 2.5); // eyebrow
  circle(c, cx + 9, headY - 1, 1.8, '#26221c');
  if (searching) circle(c, cx + 8, headY + 6, 2.6, '#7a3b26'); // puzzled mouth
  ellipse(c, cx + 2, headY - 10, 17, 4.5, '#e8c95a'); // hat brim
  ellipse(c, cx + 2, headY - 14, 10, 6, '#dcb84a');   // hat crown
  c.restore();
}

// ---------------------------------------------------------------- props
export function drawFence(c, x) {
  rect(c, x, GROUND_Y - 44, 8, 44, '#8a5a2e');
  rect(c, x + 40, GROUND_Y - 44, 8, 44, '#8a5a2e');
  rect(c, x - 4, GROUND_Y - 40, 56, 7, '#a96f35');
  rect(c, x - 4, GROUND_Y - 22, 56, 7, '#96602c');
}

export function drawHayBale(c, x) {
  circle(c, x + 26, GROUND_Y - 25, 26, '#e3b954');
  circle(c, x + 26, GROUND_Y - 25, 19, '#d9ab3f');
  circle(c, x + 26, GROUND_Y - 25, 12, '#e8c766');
  circle(c, x + 26, GROUND_Y - 25, 5, '#d9ab3f');
}

export function drawHaystack(c, x) {
  poly(c, [[x, GROUND_Y], [x + 26, GROUND_Y - 96], [x + 52, GROUND_Y]], '#dfa93e');
  poly(c, [[x + 10, GROUND_Y], [x + 26, GROUND_Y - 72], [x + 42, GROUND_Y]], '#eec25e');
  line(c, x + 26, GROUND_Y - 96, x + 26, GROUND_Y - 106, '#8a5a2e', 3);
  poly(c, [[x + 26, GROUND_Y - 106], [x + 42, GROUND_Y - 100], [x + 26, GROUND_Y - 95]], '#d63c2f');
}

export function drawCornRow(c, x) {
  for (let i = 0; i < 3; i += 1) {
    const sx = x + 10 + i * 17;
    line(c, sx, GROUND_Y, sx + 2, GROUND_Y - 92 - (i % 2) * 10, '#4e7d2e', 5);
    ellipse(c, sx - 6, GROUND_Y - 52 - (i % 2) * 8, 12, 5, '#5d9138', -0.7);
    ellipse(c, sx + 8, GROUND_Y - 66 - (i % 2) * 8, 12, 5, '#679c3e', 0.7);
    ellipse(c, sx + 3, GROUND_Y - 40, 6, 11, '#f2c14e', 0.2); // a ripe cob
  }
}

export function drawMud(c, x, w) {
  ellipse(c, x + w / 2, GROUND_Y + 4, w / 2, 8, '#5d4023');
  ellipse(c, x + w / 2, GROUND_Y + 3, w / 2 - 8, 5.5, '#77552e');
  ellipse(c, x + w * 0.3, GROUND_Y + 2, 12, 3, '#8a683c');
}

export function drawCornCob(c, x, y, bob) {
  const cy = y + Math.sin(bob) * 3;
  c.save();
  c.translate(x, cy);
  c.rotate(0.5);
  ellipse(c, 0, 0, 7, 13, '#f2c14e');
  ellipse(c, 0, -2, 4.5, 9, '#f7d774');
  line(c, -7, 8, -11, 14, '#5d9138', 3);
  line(c, 7, 8, 11, 14, '#5d9138', 3);
  c.restore();
}

export function drawCrate(c, x) {
  rect(c, x, GROUND_Y - 46, 48, 46, '#a96f35');
  rect(c, x, GROUND_Y - 46, 48, 7, '#8a5a2e');
  rect(c, x, GROUND_Y - 7, 48, 7, '#8a5a2e');
  line(c, x + 3, GROUND_Y - 42, x + 45, GROUND_Y - 4, '#8a5a2e', 4);
  line(c, x + 45, GROUND_Y - 42, x + 3, GROUND_Y - 4, '#8a5a2e', 4);
  rect(c, x + 6, GROUND_Y - 92, 40, 46, '#b57a3e');
  rect(c, x + 6, GROUND_Y - 92, 40, 7, '#96602c');
  line(c, x + 9, GROUND_Y - 88, x + 43, GROUND_Y - 50, '#96602c', 4);
}

export function drawBarrel(c, x) {
  rect(c, x + 3, GROUND_Y - 56, 42, 56, '#8a5a2e');
  ellipse(c, x + 24, GROUND_Y - 56, 21, 6, '#a96f35');
  rect(c, x + 1, GROUND_Y - 42, 46, 5, '#5d5d66');
  rect(c, x + 1, GROUND_Y - 16, 46, 5, '#5d5d66');
}

export function drawOven(c, x, flame) {
  // Body: a black iron range with a door, a stovepipe and a warning glow.
  rect(c, x, GROUND_Y - 66, 92, 66, '#33333c');
  rect(c, x, GROUND_Y - 66, 92, 8, '#232329');
  rect(c, x + 66, GROUND_Y - 92, 12, 28, '#232329');
  rect(c, x + 12, GROUND_Y - 52, 52, 40, '#1d1d22');
  const glow = flame > 0.5 ? '#ff7a26' : '#a33d12';
  rect(c, x + 16, GROUND_Y - 48, 44, 32, glow);
  rect(c, x + 16, GROUND_Y - 48, 44, 5, '#ffb35c');
  circle(c, x + 82, GROUND_Y - 40, 4, '#c8c8d2');
  if (flame > 0.05) { // the fire bursts up the chimney side in waves
    const h = 30 * flame;
    poly(c, [[x + 6, GROUND_Y - 66], [x + 14, GROUND_Y - 66 - h], [x + 22, GROUND_Y - 66]], '#ff8b2e');
    poly(c, [[x + 10, GROUND_Y - 66], [x + 14, GROUND_Y - 66 - h * 0.6], [x + 18, GROUND_Y - 66]], '#ffc93c');
  }
}

export function drawTable(c, x) {
  rect(c, x - 6, GROUND_Y - 62, 128, 9, '#7a4a24'); // top the turkey ducks under
  rect(c, x, GROUND_Y - 53, 8, 53, '#65401f');
  rect(c, x + 108, GROUND_Y - 53, 8, 53, '#65401f');
  // A tablecloth stripe and the dreaded serving platter on top.
  rect(c, x - 6, GROUND_Y - 62, 128, 3, '#c33d2e');
  ellipse(c, x + 58, GROUND_Y - 66, 26, 6, '#d9dee6');
  ellipse(c, x + 58, GROUND_Y - 68, 18, 4, '#eef1f6');
}

export function drawPantry(c, x) {
  rect(c, x, GROUND_Y - 118, 64, 118, '#6e4525');
  rect(c, x + 5, GROUND_Y - 112, 54, 50, '#7d5029');
  rect(c, x + 5, GROUND_Y - 56, 54, 48, '#7d5029');
  circle(c, x + 52, GROUND_Y - 62, 3.5, '#f2c14e');
  rect(c, x - 3, GROUND_Y - 122, 70, 6, '#5d3a1e');
}

export function drawWindowFinale(c, x) {
  // The kitchen window, wide open: daylight, curtains, freedom beyond.
  rect(c, x - 8, GROUND_Y - 196, 116, 150, '#5d3a1e');
  rect(c, x, GROUND_Y - 188, 100, 134, '#bfe3f2');
  rect(c, x, GROUND_Y - 188, 100, 60, '#d8f0fa');
  circle(c, x + 76, GROUND_Y - 160, 13, '#ffd94d');
  ellipse(c, x + 30, GROUND_Y - 92, 26, 9, '#8fce6e');
  ellipse(c, x + 72, GROUND_Y - 84, 30, 10, '#79bd5c');
  poly(c, [[x, GROUND_Y - 188], [x + 26, GROUND_Y - 188], [x + 8, GROUND_Y - 130], [x, GROUND_Y - 118]], '#c33d2e');
  poly(c, [[x + 100, GROUND_Y - 188], [x + 74, GROUND_Y - 188], [x + 92, GROUND_Y - 130], [x + 100, GROUND_Y - 118]], '#c33d2e');
  rect(c, x - 14, GROUND_Y - 54, 128, 10, '#7a4a24'); // the sill he leaps from
}

export function drawKnifeProjectile(c, x, y, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  rect(c, -14, -3, 11, 6, '#5a3a22');       // handle
  poly(c, [[-3, -5], [20, -1], [-3, 4]], '#d9dee6'); // blade
  c.restore();
}

// ------------------------------------------------------------- scenery
const SKIES = [
  ['#7ec8e3', '#cfeef7'],   // farmyard morning
  ['#f2a65a', '#f7d774'],   // barnyard-gate sunset
  ['#4a3430', '#6e4a3a'],   // kitchen lamplight (wall wash)
];

export function drawSky(c, stage, t) {
  const [top, bottom] = SKIES[stage];
  const grad = c.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  c.fillStyle = grad;
  c.fillRect(0, 0, VIEW_W, GROUND_Y);
  if (stage === 0) {
    circle(c, 700, 64, 27, '#ffd94d');
    ellipse(c, 200 - (t * 6) % 300, 70, 44, 13, 'rgba(255,255,255,0.85)');
    ellipse(c, 560 - (t * 4) % 260, 110, 34, 10, 'rgba(255,255,255,0.7)');
  } else if (stage === 1) {
    circle(c, 120, 300, 34, '#ffdf8a');
    ellipse(c, 700 - (t * 5) % 300, 84, 40, 11, 'rgba(255,240,220,0.8)');
  } else {
    // Kitchen wall: warm panels, a hanging lamp, utensils on a rail.
    rect(c, 0, 30, VIEW_W, 3, '#3a2723');
    for (let i = 0; i < 4; i += 1) {
      const lx = 140 + i * 240;
      line(c, lx, 0, lx, 40, '#2c1d18', 3);
      ellipse(c, lx, 56, 26, 12, '#ffb35c');
      ellipse(c, lx, 52, 15, 7, '#ffd94d');
    }
  }
}

export function drawFarLayer(c, stage, scroll) {
  if (stage === 2) {
    // Kitchen shelves with jars and plates, sliding slow.
    const off = -(scroll * 0.25) % 320;
    for (let base = off - 320; base < VIEW_W + 320; base += 320) {
      rect(c, base, 150, 300, 8, '#5d3a1e');
      rect(c, base, 262, 300, 8, '#5d3a1e');
      rect(c, base + 30, 118, 26, 32, '#b8542e');
      rect(c, base + 70, 124, 20, 26, '#d98a33');
      circle(c, base + 140, 134, 16, '#e8e2d2');
      rect(c, base + 200, 116, 30, 34, '#7d8a99');
      rect(c, base + 40, 232, 22, 30, '#8a9a5b');
      rect(c, base + 96, 238, 18, 24, '#b8542e');
      circle(c, base + 190, 246, 15, '#e8e2d2');
      rect(c, base + 250, 230, 26, 32, '#a96f35');
    }
    return;
  }
  // Rolling hills, a red barn and a windmill on the farm stages.
  const off = -(scroll * 0.2) % 720;
  c.fillStyle = stage === 0 ? '#8fce6e' : '#c98d4e';
  c.beginPath();
  c.moveTo(0, GROUND_Y);
  for (let base = off - 720; base < VIEW_W + 720; base += 720) {
    c.quadraticCurveTo(base + 180, GROUND_Y - 130, base + 360, GROUND_Y - 40);
    c.quadraticCurveTo(base + 540, GROUND_Y - 110, base + 720, GROUND_Y - 20);
  }
  c.lineTo(VIEW_W, GROUND_Y);
  c.closePath();
  c.fill();
  for (let base = off - 720; base < VIEW_W + 720; base += 720) {
    const bx = base + 470;
    rect(c, bx, GROUND_Y - 108, 92, 68, '#b03a2e'); // barn
    poly(c, [[bx - 6, GROUND_Y - 108], [bx + 46, GROUND_Y - 140], [bx + 98, GROUND_Y - 108]], '#7e2a20');
    rect(c, bx + 32, GROUND_Y - 76, 28, 36, '#7e2a20');
    line(c, bx + 32, GROUND_Y - 76, bx + 60, GROUND_Y - 40, '#e8e2d2', 3);
    line(c, bx + 60, GROUND_Y - 76, bx + 32, GROUND_Y - 40, '#e8e2d2', 3);
    // windmill
    const wx = base + 130;
    line(c, wx, GROUND_Y - 40, wx, GROUND_Y - 150, '#6e6e78', 5);
    const rot = scroll * 0.002;
    for (let i = 0; i < 4; i += 1) {
      const a = rot + (i * Math.PI) / 2;
      line(c, wx, GROUND_Y - 150, wx + Math.cos(a) * 34, GROUND_Y - 150 + Math.sin(a) * 34, '#8a8a96', 4);
    }
  }
}

export function drawMidLayer(c, stage, scroll) {
  if (stage === 2) {
    // A tiled splashback band along the kitchen wall.
    const off = -(scroll * 0.55) % 64;
    for (let x = off - 64; x < VIEW_W + 64; x += 64) {
      rect(c, x, GROUND_Y - 64, 62, 62, '#7d6a58');
      rect(c, x + 2, GROUND_Y - 62, 58, 58, '#8d7a66');
    }
    return;
  }
  // A fence line and round trees, nearer than the hills.
  const off = -(scroll * 0.5) % 240;
  for (let base = off - 240; base < VIEW_W + 240; base += 240) {
    circle(c, base + 170, GROUND_Y - 118, 34, stage === 0 ? '#5d9138' : '#8a6a2e');
    circle(c, base + 196, GROUND_Y - 100, 26, stage === 0 ? '#679c3e' : '#9a7836');
    rect(c, base + 182, GROUND_Y - 96, 8, 40, '#6e4525');
    for (let i = 0; i < 4; i += 1) rect(c, base + i * 60, GROUND_Y - 58, 6, 30, '#96602c');
    rect(c, base - 4, GROUND_Y - 52, 244, 5, '#a96f35');
    rect(c, base - 4, GROUND_Y - 40, 244, 5, '#96602c');
  }
}

export function drawGround(c, stage, scroll) {
  if (stage === 2) {
    rect(c, 0, GROUND_Y, VIEW_W, 88, '#9a7a56');
    const off = -(scroll) % 56;
    for (let x = off - 56; x < VIEW_W + 56; x += 56) {
      rect(c, x, GROUND_Y, 54, 40, '#a5855f');
      rect(c, x + 28, GROUND_Y + 42, 54, 40, '#a5855f');
    }
    rect(c, 0, GROUND_Y, VIEW_W, 4, '#6e5236');
    return;
  }
  rect(c, 0, GROUND_Y, VIEW_W, 88, stage === 0 ? '#79bd5c' : '#b57a3e');
  rect(c, 0, GROUND_Y, VIEW_W, 10, stage === 0 ? '#8fce6e' : '#c98d4e');
  rect(c, 0, GROUND_Y + 34, VIEW_W, 54, stage === 0 ? '#6cae50' : '#a96f35');
  // Scrolling ground flecks so the speed reads.
  const off = -(scroll) % 90;
  c.fillStyle = stage === 0 ? '#5d9c42' : '#96602c';
  for (let x = off - 90; x < VIEW_W + 90; x += 90) {
    c.fillRect(x + 20, GROUND_Y + 18, 16, 4);
    c.fillRect(x + 58, GROUND_Y + 52, 12, 4);
  }
}

// ------------------------------------------------------------- bubbles
export function drawSpeechBubble(c, x, y, text) {
  c.font = 'bold 15px system-ui, sans-serif';
  const w = c.measureText(text).width + 22;
  const h = 30;
  const bx = Math.min(Math.max(x - w / 2, 6), VIEW_W - w - 6);
  c.fillStyle = 'rgba(255,252,244,0.96)';
  c.beginPath();
  c.roundRect(bx, y - h, w, h, 9);
  c.fill();
  c.beginPath(); // the little tail
  c.moveTo(x - 6, y - 2);
  c.lineTo(x + 6, y - 2);
  c.lineTo(x, y + 9);
  c.closePath();
  c.fill();
  c.fillStyle = '#33241a';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, bx + w / 2, y - h / 2 + 1);
}
