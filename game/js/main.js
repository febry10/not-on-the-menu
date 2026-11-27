// main.js — Not on the Menu: boots the canvas, owns the game state and
// the fixed-step loop, runs the collisions between Wattle, Hank, the
// hazards and the corn, and draws each frame. Screens: title -> play ->
// end (caught or escaped), with restart. A ?shot=title|chase|kitchen|
// escaped|caught parameter stages one deterministic scene for the
// maker's screenshots, and window.advanceTime / render_game_to_text
// expose the simulation to headless play-tests.

import {
  BASE_SPEED, CORN_BURST_SPEED, CORN_BURST_TIME, ESCAPE_DISTANCE, GROUND_Y, HEART_BONUS,
  METRES_PER_PIXEL, MUD_SLOW, RAMP_SPEED, SCORE_CLOSE_CALL, SCORE_PER_CORN,
  SCORE_PER_METRE, STAGE_NAMES, STAGE_SUBTITLES, STEP, STUMBLE_SPEED,
  TURKEY_X, VIEW_H, VIEW_W,
} from './config.js';
import {
  bindInput, duckHeld, resetInput, takeAnyPress, takeMutePress,
  takePausePress, takePress,
} from './input.js';
import { initAudio, isMuted, setMuted, sfx, updateMusic } from './audio.js';
import {
  drawBarrel, drawCornCob, drawCornRow, drawCrate, drawFarLayer, drawFence,
  drawFarmer, drawGround, drawHayBale, drawHaystack, drawKnifeProjectile,
  drawMidLayer, drawMud, drawOven, drawPantry, drawSky, drawSpeechBubble,
  drawTable, drawTurkey, drawWindowFinale,
} from './sprites.js';
import {
  KIND_INFO, createRng, createWorld, ovenFlame, stageForDistance, updateWorld,
} from './world.js';
import {
  cornSparkle, createFarmer, createParticles, createTurkey, drawParticles,
  dustPuff, escapeConfetti, burstFeathers, farmerGap, knifeSpawn, mudSplash,
  resetFarmer, resetTurkey, stepFarmer, stepKnives, stepTurkey, turkeyHitbox,
  updateParticles,
} from './entities.js';
import { drawHud, drawMuteBadge, drawPauseVeil, drawPopups, drawStageBanner } from './hud.js';
import { RESTART_BUTTON, START_BUTTON, drawEndScreen, drawTitleScreen, pointInRect } from './screens.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const SHOT = params.get('shot');
const SHOT_SEED = Number(params.get('seed') ?? 7) || 7;

let rng = createRng(SHOT_SEED);

const game = {
  screen: 'title',
  paused: false,
  time: 0,
  score: 0,
  distanceM: 0,
  cornCount: 0,
  closeCalls: 0,
  stage: 0,
  outcome: null,
  endAt: -10,
  best: loadBest(),
  farmerGap: 350,
  banner: null,
  popups: [],
  knives: [],
  turkeyBubble: '',
  turkeyBubbleUntil: -1,
  escapedFx: false,
  frame: 0,
};
game.turkey = createTurkey();
game.farmer = createFarmer(rng);
game.world = createWorld();
game.particles = createParticles();

function loadBest() {
  try {
    return Number(window.localStorage.getItem('notOnTheMenuBest') ?? 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem('notOnTheMenuBest', String(Math.floor(game.best)));
  } catch { /* private mode: the best is a session pleasure only */ }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

// ------------------------------------------------------------------ runs
function newRun(seed) {
  rng = createRng(seed ?? ((Math.random() * 1e9) | 0));
  resetTurkey(game.turkey);
  resetFarmer(game.farmer, rng);
  game.world = createWorld();
  game.particles = createParticles();
  game.knives = [];
  game.popups = [];
  game.score = 0;
  game.distanceM = 0;
  game.cornCount = 0;
  game.closeCalls = 0;
  game.stage = 0;
  game.outcome = null;
  game.paused = false;
  game.escapedFx = false;
  game.banner = { stage: 0, title: STAGE_NAMES[0], subtitle: STAGE_SUBTITLES[0], from: game.time, until: game.time + 2.2 };
  game.screen = 'play';
  announce('The chase is on! Wattle is running from Farmer Hank.');
}

function endRun(outcome) {
  game.outcome = outcome;
  game.screen = 'end';
  game.endAt = game.time;
  if (outcome === 'escaped') {
    game.score += game.turkey.hearts * HEART_BONUS;
    sfx.escaped();
    announce(`Escaped! Final score ${Math.floor(game.score)}.`);
  } else {
    sfx.caught();
    announce(`Caught! Final score ${Math.floor(game.score)}.`);
  }
  if (game.score > game.best) {
    game.best = game.score;
    saveBest();
  }
}

function popup(text, x, y, color = '#ffd94d') {
  game.popups.push({ text, x, y, color, at: game.time });
}

function hitTurkey(source) {
  const t = game.turkey;
  if (t.invincible > 0 || game.screen !== 'play') return;
  t.hearts -= 1;
  t.invincible = 1.6;
  t.stumble = 0.9;
  t.wasClose = false;
  burstFeathers(game.particles, TURKEY_X + 31, t.y - 30, 12);
  popup(source === 'knife' ? 'SLICED! -1 ♥' : 'OUCH! -1 ♥', TURKEY_X + 31, t.y - 84, '#ff8b6a');
  sfx.hit();
  if (t.hearts <= 0) endRun('caught');
}

// ------------------------------------------------------------- simulation
function nominalSpeed() {
  return BASE_SPEED + RAMP_SPEED * Math.min(1, game.distanceM / ESCAPE_DISTANCE);
}

function actualSpeed() {
  const t = game.turkey;
  if (t.hidden) return 0;
  let speed = nominalSpeed();
  if (t.burst > 0) speed += CORN_BURST_SPEED;
  if (t.stumble > 0) speed *= STUMBLE_SPEED;
  if (t.inMud && t.grounded) speed *= MUD_SLOW;
  return speed;
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function stepPlay(dt) {
  const t = game.turkey;
  // Input: one queued press per step; taps and keys both mean jump here.
  let jumpPressed = false;
  const press = takePress();
  if (press === 'jump' || press === 'confirm' || (press && press.kind === 'tap')) jumpPressed = true;

  const turkeyEvents = stepTurkey(t, { jumpPressed, duckHeld: duckHeld() }, dt, actualSpeed());
  for (const e of turkeyEvents) {
    if (e === 'jump') { sfx.jump(); dustPuff(game.particles, TURKEY_X + 26, GROUND_Y, 4); }
    if (e === 'flap') { sfx.flap(); burstFeathers(game.particles, TURKEY_X + 20, t.y - 16, 3); }
    if (e === 'land') dustPuff(game.particles, TURKEY_X + 28, GROUND_Y, 5);
  }

  const paceBase = nominalSpeed();
  const speed = actualSpeed();
  const scrollDelta = speed * dt;
  game.distanceM += scrollDelta * METRES_PER_PIXEL;
  game.score += scrollDelta * METRES_PER_PIXEL * SCORE_PER_METRE;

  const newStage = stageForDistance(game.distanceM);
  if (newStage !== game.stage) {
    game.stage = newStage;
    game.banner = { stage: newStage, title: STAGE_NAMES[newStage], subtitle: STAGE_SUBTITLES[newStage], from: game.time, until: game.time + 2.4 };
    sfx.stage();
  }

  updateWorld(game.world, scrollDelta, game.stage, game.distanceM, rng);

  // Hiding: ducking on the ground inside a piece of cover.
  const box = turkeyHitbox(t);
  const centre = TURKEY_X + 31;
  t.hideItem = null;
  t.inMud = false;
  for (const item of game.world.items) {
    const info = KIND_INFO[item.kind];
    if (info.hide && centre > item.x - 4 && centre < item.x + item.w + 4) t.hideItem = item;
    if (item.kind === 'mud' && t.grounded && centre > item.x && centre < item.x + item.w) t.inMud = true;
  }
  const wasHidden = t.hidden;
  t.hidden = Boolean(t.ducking && t.grounded && t.hideItem);
  if (t.hidden && !wasHidden) popup('HIDDEN!', centre, t.y - 66, '#8fce6e');

  // The farmer.
  const farmerEvents = stepFarmer(game.farmer, t, dt, paceBase, speed, game.stage, game.time);
  for (const e of farmerEvents) {
    if (e.type === 'throw') {
      const from = knifeSpawn(game.farmer);
      const targetX = TURKEY_X + 31;
      const targetY = t.y - 22;
      const vx = paceBase + 470 - speed;
      const flight = Math.max(0.2, (targetX - from.x) / vx);
      const vy = (targetY - from.y - 0.5 * 950 * flight * flight) / flight;
      game.knives.push({ x: from.x, y: from.y, vx, vy, angle: 0 });
      sfx.knifeThrow();
    } else if (e.type === 'grab') {
      endRun('caught');
    } else if (e.type === 'spotted') {
      sfx.spotted();
      game.turkeyBubble = '!!';
      game.turkeyBubbleUntil = game.time + 0.7;
    } else if (e.type === 'searchStart') {
      sfx.search();
    } else if (e.type === 'lunge' && game.farmerGap < 300) {
      game.turkeyBubble = 'GOBBLE!';
      game.turkeyBubbleUntil = game.time + 0.8;
    }
  }
  game.farmerGap = farmerGap(game.farmer);
  if (game.screen !== 'play') return; // a grab may have ended the run above

  // Knives.
  const stuck = stepKnives(game.knives, dt);
  for (const k of stuck) dustPuff(game.particles, k.x, GROUND_Y, 3);
  game.knives = game.knives.filter((k) => !stuck.includes(k) && k.x < VIEW_W + 60);
  for (const k of [...game.knives]) {
    if (overlaps({ x: k.x - 12, y: k.y - 6, w: 24, h: 12 }, box)) {
      game.knives.splice(game.knives.indexOf(k), 1);
      hitTurkey('knife');
    }
  }

  // World items: corn, hazards, the window.
  for (const item of game.world.items) {
    const info = KIND_INFO[item.kind];
    if (item.kind === 'corn') {
      const dx = item.x + 13 - centre;
      const dy = item.cy - (t.y - 26);
      if (dx * dx + dy * dy < 40 * 40) {
        item.taken = true;
        game.cornCount += 1;
        game.score += SCORE_PER_CORN;
        t.burst = CORN_BURST_TIME;
        cornSparkle(game.particles, item.x + 13, item.cy);
        popup(`+${SCORE_PER_CORN}`, item.x + 13, item.cy - 18);
        sfx.corn();
      }
    } else if (item.kind === 'window') {
      if (item.x <= TURKEY_X + 26) {
        escapeConfetti(game.particles, TURKEY_X + 60, GROUND_Y - 120);
        endRun('escaped');
        return;
      }
    } else if (info.hazard) {
      let h = info.h;
      if (item.kind === 'oven' && ovenFlame(item, game.time) > 0.5) h += 30;
      const hazardBox = { x: item.x + 4, y: GROUND_Y - h, w: item.w - 8, h };
      if (overlaps(hazardBox, box)) hitTurkey('hazard');
    }
  }

  // Close calls: Hank nearly had him, then lost ground again.
  if (game.farmerGap < 95) t.wasClose = true;
  if (t.wasClose && game.farmerGap > 215) {
    t.wasClose = false;
    game.closeCalls += 1;
    game.score += SCORE_CLOSE_CALL;
    popup(`CLOSE! +${SCORE_CLOSE_CALL}`, centre, t.y - 92, '#8fce6e');
    sfx.closeCall();
  }

  // Ground dressing: run dust and mud splashes.
  if (t.grounded && speed > 30 && game.frame % 7 === 0) {
    if (t.inMud) mudSplash(game.particles, centre - 10, GROUND_Y);
    else dustPuff(game.particles, TURKEY_X + 8, GROUND_Y, 1);
  }
  game.popups = game.popups.filter((p) => game.time - p.at < 1.15);
}

function stepGame(dt) {
  game.time += dt;
  game.frame += 1;
  if (takeAnyPress()) initAudio();
  if (takeMutePress()) setMuted(!isMuted());

  if (game.screen === 'play') {
    if (takePausePress()) game.paused = !game.paused;
    if (!game.paused) stepPlay(dt);
  } else {
    // Menus: any press starts; a tap must land on the button when the
    // screen has one, and the end screen ignores input for a beat so the
    // tap that died trying cannot skip the tally.
    const press = takePress();
    if (press) {
      if (game.screen === 'title') {
        if (press === 'jump' || press === 'confirm' || (press.kind === 'tap' && pointInRect(press.x, press.y, START_BUTTON)) || press.kind === 'tap') {
          sfx.click();
          newRun();
        }
      } else if (game.screen === 'end' && game.time - game.endAt > 0.7) {
        if (press === 'jump' || press === 'confirm' || (press.kind === 'tap' && pointInRect(press.x, press.y, RESTART_BUTTON))) {
          sfx.click();
          newRun();
        }
      }
    }
    if (game.screen === 'end' && game.outcome === 'escaped' && !game.escapedFx) {
      game.escapedFx = true;
      escapeConfetti(game.particles, 770, GROUND_Y - 130);
    }
  }
  updateParticles(game.particles, dt, game.screen === 'play' ? actualSpeed() : 0);
  updateMusic(dt, game.screen === 'play' && !game.paused);
}

// ---------------------------------------------------------------- drawing
function drawItem(c, item) {
  switch (item.kind) {
    case 'fence': drawFence(c, item.x); break;
    case 'haybale': drawHayBale(c, item.x); break;
    case 'haystack': drawHaystack(c, item.x); break;
    case 'cornrow': drawCornRow(c, item.x); break;
    case 'mud': drawMud(c, item.x, item.w); break;
    case 'corn': drawCornCob(c, item.x + 13, item.cy, game.time * 3 + item.phase); break;
    case 'crate': drawCrate(c, item.x); break;
    case 'barrel': drawBarrel(c, item.x); break;
    case 'oven': drawOven(c, item.x, ovenFlame(item, game.time)); break;
    case 'table': drawTable(c, item.x); break;
    case 'pantry': drawPantry(c, item.x); break;
    case 'window': drawWindowFinale(c, item.x); break;
    default: break;
  }
}

function render() {
  const c = ctx;
  const t = game.turkey;
  const stage = game.screen === 'title' ? 0 : game.stage;
  const scroll = game.screen === 'title' ? game.time * 46 : game.world.scroll;

  drawSky(c, stage, game.time);
  drawFarLayer(c, stage, scroll);
  drawMidLayer(c, stage, scroll);
  drawGround(c, stage, scroll);

  if (game.screen === 'title') {
    drawTitleScreen(c, game);
    drawParticles(c, game.particles);
    return;
  }

  // Mud lies on the ground; everything else stands in the world.
  for (const item of game.world.items) if (item.kind === 'mud') drawItem(c, item);
  for (const item of game.world.items) if (item.kind !== 'mud') drawItem(c, item);

  // Hank first: Wattle overlaps him when the grab is on. On the end screen
  // the cast is drawn by the screen itself, so the world stays empty.
  if (game.screen === 'play') {
    drawFarmer(c, game.farmer.x, GROUND_Y, {
      state: game.farmer.state,
      runPhase: game.farmer.runPhase,
      holdsKnife: game.stage >= 1,
    });

    const blink = t.invincible > 0 && Math.floor(game.time * 12) % 2 === 0;
    if (!blink) {
      drawTurkey(c, TURKEY_X, t.y, {
        runPhase: t.runPhase,
        flapPhase: t.flapPhase,
        grounded: t.grounded,
        ducking: t.ducking,
        squash: t.squash,
        panic: game.farmerGap < 170,
      });
    }
    // Cover draws over a hidden turkey: he is behind the hay, not in front.
    if (t.hidden && t.hideItem) drawItem(c, t.hideItem);

    for (const k of game.knives) drawKnifeProjectile(c, k.x, k.y, k.angle);
  }
  drawParticles(c, game.particles);

  if (game.time < game.farmer.bubbleUntil && game.screen === 'play') {
    drawSpeechBubble(c, game.farmer.x + 30, GROUND_Y - 128, game.farmer.bubbleText);
  }
  if (game.time < game.turkeyBubbleUntil && game.screen === 'play') {
    drawSpeechBubble(c, TURKEY_X + 34, t.y - 92, game.turkeyBubble);
  }

  if (game.screen === 'play') {
    drawHud(c, game);
    drawStageBanner(c, game);
    drawPopups(c, game);
    if (game.paused) drawPauseVeil(c);
  } else if (game.screen === 'end') {
    drawEndScreen(c, game);
  }
  drawMuteBadge(c, isMuted());
}

// ------------------------------------------------------- staged scenes
function place(kind, x, extra = {}) {
  const info = KIND_INFO[kind];
  const item = { kind, x, w: info.w, cy: null, phase: 0, flameOffset: 0, taken: false, ...extra };
  game.world.items.push(item);
  return item;
}

function setupShot(name) {
  resetInput();
  rng = createRng(SHOT_SEED);
  resetTurkey(game.turkey);
  resetFarmer(game.farmer, rng);
  game.world = createWorld();
  game.particles = createParticles();
  game.knives = [];
  game.popups = [];
  game.time = 12; // a fixed clock: animations land on the same frame every take

  if (name === 'title') {
    game.screen = 'title';
    return;
  }
  if (name === 'chase') {
    game.screen = 'play';
    game.distanceM = 318;
    game.score = 412;
    game.cornCount = 5;
    game.stage = 0;
    game.world.scroll = 4200;
    const t = game.turkey;
    t.y = GROUND_Y - 96; // mid-leap over the fence
    t.vy = 130;
    t.grounded = false;
    place('fence', 306);
    place('corn', 436, { cy: GROUND_Y - 128 });
    place('corn', 482, { cy: GROUND_Y - 104 });
    place('haystack', 800);
    place('mud', 60, { w: 120 });
    game.farmer.x = TURKEY_X - 128;
    game.farmer.state = 'lunge';
    game.farmer.bubbleText = 'MY DINNER!';
    game.farmer.bubbleUntil = game.time + 30;
    game.farmerGap = 128;
    popup('+25', 420, GROUND_Y - 150);
    game.popups[0].at = game.time;
    return;
  }
  if (name === 'kitchen') {
    game.screen = 'play';
    game.distanceM = 1235;
    game.score = 1560;
    game.cornCount = 11;
    game.closeCalls = 2;
    game.stage = 2;
    game.turkey.hearts = 2;
    game.world.scroll = 26000;
    const oven = place('oven', 618);
    oven.flameOffset = (1.7 - (game.time % 3) + 3) % 3; // flame at full blaze
    place('table', TURKEY_X - 24);
    place('pantry', 856);
    place('corn', 520, { cy: GROUND_Y - 30 });
    const t = game.turkey;
    t.ducking = true; // tucked under the table as the knife flies over
    game.knives.push({ x: 512, y: GROUND_Y - 96, vx: 700, vy: -40, angle: 0.7 });
    game.farmer.x = TURKEY_X - 238;
    game.farmerGap = 238;
    return;
  }
  if (name === 'escaped' || name === 'caught') {
    game.screen = 'end';
    game.outcome = name;
    game.endAt = game.time - 2;
    game.escapedFx = true;
    if (name === 'escaped') {
      game.distanceM = ESCAPE_DISTANCE;
      game.cornCount = 14;
      game.closeCalls = 3;
      game.turkey.hearts = 2;
      game.score = ESCAPE_DISTANCE + 14 * SCORE_PER_CORN + 3 * SCORE_CLOSE_CALL + 2 * HEART_BONUS;
      game.stage = 2;
      escapeConfetti(game.particles, 770, GROUND_Y - 140);
    } else {
      game.distanceM = 864;
      game.cornCount = 6;
      game.closeCalls = 1;
      game.turkey.hearts = 0;
      game.score = 864 + 6 * SCORE_PER_CORN + SCORE_CLOSE_CALL;
      game.stage = 1;
    }
    if (game.score > game.best) game.best = game.score;
    return;
  }
  game.screen = 'title';
}

// ------------------------------------------------------------ test hooks
window.__game = game; // play-test hook: scenarios drive the real state
window.advanceTime = (ms) => {
  const steps = Math.max(0, Math.round(ms / (STEP * 1000)));
  for (let i = 0; i < steps; i += 1) stepGame(STEP);
  render();
};

window.render_game_to_text = () => JSON.stringify({
  screen: game.screen,
  paused: game.paused,
  stage: game.stage,
  outcome: game.outcome,
  distanceM: Math.floor(game.distanceM),
  score: Math.floor(game.score),
  corn: game.cornCount,
  closeCalls: game.closeCalls,
  hearts: game.turkey.hearts,
  farmerGap: Math.round(game.farmerGap),
  farmerState: game.farmer.state,
  turkey: {
    y: Math.round(game.turkey.y),
    grounded: game.turkey.grounded,
    ducking: game.turkey.ducking,
    hidden: game.turkey.hidden,
    inMud: game.turkey.inMud,
  },
  items: game.world.items.map((i) => i.kind),
  ahead: game.world.items
    .filter((i) => i.x > TURKEY_X - 90 && i.x < TURKEY_X + 780)
    .map((i) => ({ k: i.kind, dx: Math.round(i.x - TURKEY_X) })),
  knives: game.knives.length,
});

// ------------------------------------------------------------------ boot
bindInput(canvas);
if (SHOT) {
  setupShot(SHOT);
  render();
} else {
  let last = performance.now();
  let acc = 0;
  const frameLoop = (now) => {
    acc += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      stepGame(STEP);
      acc -= STEP;
    }
    render();
    requestAnimationFrame(frameLoop);
  };
  requestAnimationFrame(frameLoop);
}
