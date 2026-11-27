// hud.js — everything drawn over the run itself: the score and distance
// readouts, the hearts, the stage banner, the floating score popups, the
// pause veil, and above all the HANK-O-METER — the farmer proximity bar
// that tells the player at a glance how close the grab is.

import { ESCAPE_DISTANCE, STAGE_NAMES, VIEW_W } from './config.js';

function panel(c, x, y, w, h) {
  c.fillStyle = 'rgba(38,24,12,0.62)';
  c.beginPath();
  c.roundRect(x, y, w, h, 10);
  c.fill();
}

function drawHeart(c, x, y, filled) {
  c.save();
  c.translate(x, y);
  c.fillStyle = filled ? '#e0483a' : 'rgba(255,255,255,0.25)';
  c.beginPath();
  c.moveTo(0, 9);
  c.bezierCurveTo(-13, -3, -8, -14, 0, -7);
  c.bezierCurveTo(8, -14, 13, -3, 0, 9);
  c.fill();
  c.restore();
}

export function drawHud(c, game) {
  const { score, distanceM, turkey, stage } = game;
  panel(c, 14, 12, 218, 64);
  c.fillStyle = '#ffd94d';
  c.font = 'bold 12px system-ui, sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.fillText('SCORE', 26, 32);
  c.fillStyle = '#fff7e8';
  c.font = 'bold 26px system-ui, sans-serif';
  c.fillText(String(Math.floor(score)), 26, 62);
  c.fillStyle = '#ffd94d';
  c.font = 'bold 12px system-ui, sans-serif';
  c.fillText('DISTANCE', 118, 32);
  c.fillStyle = '#fff7e8';
  c.font = 'bold 20px system-ui, sans-serif';
  c.fillText(`${Math.floor(distanceM)}m`, 118, 62);

  // Hearts and the stage name, top right.
  panel(c, VIEW_W - 196, 12, 182, 64);
  for (let i = 0; i < 3; i += 1) drawHeart(c, VIEW_W - 168 + i * 30, 36, i < turkey.hearts);
  c.fillStyle = '#ffd94d';
  c.font = 'bold 12px system-ui, sans-serif';
  c.textAlign = 'right';
  c.fillText(STAGE_NAMES[stage], VIEW_W - 26, 66);
  c.textAlign = 'left';

  drawProximityMeter(c, game);
  drawProgressBar(c, distanceM);
}

function drawProgressBar(c, distanceM) {
  const w = 420;
  const x = (VIEW_W - w) / 2;
  const y = 16;
  c.fillStyle = 'rgba(38,24,12,0.55)';
  c.beginPath();
  c.roundRect(x, y, w, 12, 6);
  c.fill();
  const frac = Math.min(1, distanceM / ESCAPE_DISTANCE);
  c.fillStyle = '#8fce6e';
  c.beginPath();
  c.roundRect(x + 2, y + 2, (w - 4) * frac, 8, 4);
  c.fill();
  c.fillStyle = '#fff7e8';
  c.font = 'bold 10px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('THE WINDOW', x + w / 2, y + 24);
  c.textAlign = 'left';
}

function drawProximityMeter(c, game) {
  const gap = game.farmerGap; // px; small is deadly
  const w = 300;
  const x = (VIEW_W - w) / 2;
  const y = 500;
  const danger = gap < 150;
  const pulse = danger ? 0.78 + Math.sin(game.time * 14) * 0.22 : 1;
  c.save();
  c.globalAlpha = pulse;
  panel(c, x - 10, y - 24, w + 20, 40);
  c.fillStyle = '#ffb35c';
  c.font = 'bold 11px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText(danger ? 'HANK IS RIGHT BEHIND YOU!' : 'HANK-O-METER', x + w / 2, y - 10);
  // Track: farmer marker slides from the left toward the turkey at right.
  c.fillStyle = 'rgba(255,255,255,0.25)';
  c.beginPath();
  c.roundRect(x, y, w, 7, 3.5);
  c.fill();
  const frac = Math.max(0, Math.min(1, 1 - gap / 620));
  c.fillStyle = danger ? '#e0483a' : '#f2c14e';
  c.beginPath();
  c.roundRect(x, y, w * frac, 7, 3.5);
  c.fill();
  c.font = '15px system-ui, sans-serif';
  c.fillText('🧑‍🌾', x + w * frac, y + 6);
  c.fillText('🦃', x + w - 4, y + 6);
  c.restore();
  c.textAlign = 'left';
}

/** Big centre banner for a stage change; alpha fades in and out. */
export function drawStageBanner(c, game) {
  const b = game.banner;
  if (!b || game.time > b.until) return;
  const remain = b.until - game.time;
  const alpha = Math.min(1, remain / 0.5, (game.time - b.from) / 0.3);
  c.save();
  c.globalAlpha = Math.max(0, alpha);
  c.fillStyle = 'rgba(38,24,12,0.72)';
  c.beginPath();
  c.roundRect(VIEW_W / 2 - 250, 168, 500, 92, 14);
  c.fill();
  c.fillStyle = '#ffd94d';
  c.font = 'bold 15px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText(`STAGE ${b.stage + 1}`, VIEW_W / 2, 196);
  c.fillStyle = '#fff7e8';
  c.font = 'bold 34px system-ui, sans-serif';
  c.fillText(b.title, VIEW_W / 2, 232);
  c.fillStyle = '#ffb35c';
  c.font = '15px system-ui, sans-serif';
  c.fillText(b.subtitle, VIEW_W / 2, 254);
  c.restore();
  c.textAlign = 'left';
}

/** Floating score popups (+25, CLOSE! +15) that drift up and fade. */
export function drawPopups(c, game) {
  c.textAlign = 'center';
  for (const pop of game.popups) {
    const age = game.time - pop.at;
    if (age > 1.1) continue;
    c.save();
    c.globalAlpha = 1 - age / 1.1;
    c.fillStyle = pop.color;
    c.font = 'bold 19px system-ui, sans-serif';
    c.fillText(pop.text, pop.x, pop.y - age * 42);
    c.restore();
  }
  c.textAlign = 'left';
}

export function drawPauseVeil(c) {
  c.fillStyle = 'rgba(20,12,6,0.6)';
  c.fillRect(0, 0, 960, 540);
  c.fillStyle = '#fff7e8';
  c.font = 'bold 40px system-ui, sans-serif';
  c.textAlign = 'center';
  c.fillText('PAUSED', 480, 250);
  c.font = '17px system-ui, sans-serif';
  c.fillStyle = '#ffd94d';
  c.fillText('Press P to keep running', 480, 286);
  c.textAlign = 'left';
}

export function drawMuteBadge(c, muted) {
  if (!muted) return;
  c.fillStyle = 'rgba(38,24,12,0.62)';
  c.beginPath();
  c.roundRect(14, 500, 108, 26, 8);
  c.fill();
  c.fillStyle = '#ffb35c';
  c.font = 'bold 12px system-ui, sans-serif';
  c.fillText('MUTED (M)', 26, 518);
}
