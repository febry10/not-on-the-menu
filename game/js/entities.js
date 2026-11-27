// entities.js — the living things: Wattle's run/jump/flap/duck physics,
// Farmer Hank's chase-search-lunge brain, his thrown carving knives, and
// the particle bursts (feathers, dust, corn sparkle, mud splash, confetti)
// that sell every hit and escape.

import {
  CORN_BURST_TIME, FARMER_CATCH_GAP, FARMER_LUNGE_BOOST, FARMER_LUNGE_EVERY,
  FARMER_LUNGE_TIME, FARMER_START_GAP, FARMER_TRAIL, FARMER_W, FAST_FALL,
  FLAP_VELOCITY, GRAVITY, GROUND_Y, JUMP_VELOCITY, KNIFE_EVERY_MAX,
  KNIFE_EVERY_MIN, SEARCH_RECOVER_GAP, SEARCH_TIME, SPOTTED_BOOST,
  START_HEARTS, TURKEY_X,
} from './config.js';

// ---------------------------------------------------------------- turkey
export function createTurkey() {
  return {
    y: GROUND_Y, vy: 0, grounded: true, flapUsed: false,
    ducking: false, hidden: false, hideItem: null,
    squash: 0, squashV: 0, runPhase: 0, flapPhase: 0,
    invincible: 0, stumble: 0, burst: 0, hearts: START_HEARTS,
    inMud: false, wasClose: false,
  };
}

export function resetTurkey(turkey) {
  Object.assign(turkey, createTurkey());
}

/** One fixed step of turkey physics. Returns events: 'jump'|'flap'|'land'. */
export function stepTurkey(t, input, dt, speed) {
  const events = [];
  if (input.jumpPressed) {
    if (t.grounded) {
      t.vy = JUMP_VELOCITY;
      t.grounded = false;
      t.squashV = -3.2;
      events.push('jump');
    } else if (!t.flapUsed) {
      t.vy = FLAP_VELOCITY;
      t.flapUsed = true;
      events.push('flap');
    }
  }
  t.ducking = input.duckHeld && t.grounded;
  if (input.duckHeld && !t.grounded) t.vy = Math.max(t.vy, FAST_FALL);
  if (!t.grounded) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    t.flapPhase += dt * 20;
    if (t.y >= GROUND_Y) {
      t.y = GROUND_Y;
      t.grounded = true;
      t.flapUsed = false;
      t.squashV = 4.4;
      events.push('land');
    }
  }
  // Squash and stretch: a damped spring back to 0.
  t.squashV += (-t.squash * 130 - t.squashV * 11) * dt;
  t.squash += t.squashV * dt;
  if (t.grounded) t.runPhase += dt * (4 + speed * 0.045);
  if (t.invincible > 0) t.invincible -= dt;
  if (t.stumble > 0) t.stumble -= dt;
  if (t.burst > 0) t.burst -= dt;
  return events;
}

/** The turkey's collision box (smaller than the drawing, for fairness). */
export function turkeyHitbox(t) {
  const h = t.ducking ? 30 : 46;
  return { x: TURKEY_X + 8, y: t.y - h, w: 46, h };
}

export function cornBurstActive(t) {
  return t.burst > 0;
}

// ---------------------------------------------------------------- farmer
export function createFarmer(rng) {
  return {
    x: TURKEY_X - FARMER_START_GAP,
    state: 'chase',
    runPhase: 0,
    lungeTimer: 3.4,
    lungeLeft: 0,
    searchTimer: 0,
    searchItem: null,
    spottedTimer: 0,
    knifeTimer: 2.6,
    bubbleText: '',
    bubbleUntil: -1,
    rng,
  };
}

export function resetFarmer(farmer, rng) {
  Object.assign(farmer, createFarmer(rng));
}

export function farmerGap(farmer) {
  return TURKEY_X - farmer.x;
}

function setBubble(farmer, text, time, seconds) {
  farmer.bubbleText = text;
  farmer.bubbleUntil = time + seconds;
}

/**
 * One fixed step of the farmer. paceBase is the turkey's nominal run speed
 * (what the farmer matches his hunt to); scroll is the world's actual
 * scroll this step (0 while the turkey hides, cut by mud and stumbles,
 * boosted by corn) — the farmer's screen motion is his pace minus scroll,
 * so anything that slows the turkey lets him gain, and hiding does not
 * stop him coming.
 * Returns events: {type:'throw'} | {type:'grab'} | {type:'spotted'} |
 * {type:'searchStart'} | {type:'searchEnd'} | {type:'lunge'}.
 */
export function stepFarmer(f, turkey, dt, paceBase, scroll, stage, time) {
  const events = [];
  const gap = farmerGap(f);
  let pace; // the farmer's own world speed

  if (f.state === 'search') {
    pace = 0; // he stands at the hiding spot, nosing around it
    f.searchTimer -= dt;
    if (!turkey.hidden) {
      f.state = 'chase';
      f.spottedTimer = 1.0;
      setBubble(f, 'THERE YOU ARE!', time, 1.1);
      events.push({ type: 'spotted' });
    } else if (f.searchTimer <= 0) {
      f.state = 'recover';
      setBubble(f, 'HMM...?', time, 1.0);
      events.push({ type: 'searchEnd' });
    }
  } else if (f.state === 'recover') {
    pace = -120; // he trudges back the way he came, sure he lost the trail
    if (gap >= SEARCH_RECOVER_GAP) {
      f.state = 'chase';
      f.lungeTimer = Math.min(f.lungeTimer, 2.2);
    }
  } else {
    // chase or lunge
    pace = paceBase - FARMER_TRAIL;
    if (f.spottedTimer > 0) {
      pace += SPOTTED_BOOST;
      f.spottedTimer -= dt;
    }
    if (gap > 640) pace += 52; // rubber-band: he hurries back into the hunt
    if (f.state === 'lunge') {
      pace += FARMER_LUNGE_BOOST;
      f.lungeLeft -= dt;
      if (f.lungeLeft <= 0) {
        f.state = 'chase';
        f.lungeTimer = FARMER_LUNGE_EVERY * (0.8 + f.rng() * 0.5);
      }
    } else {
      f.lungeTimer -= dt;
      if (f.lungeTimer <= 0 && gap < 460 && gap > 90) {
        f.state = 'lunge';
        f.lungeLeft = FARMER_LUNGE_TIME;
        setBubble(f, f.rng() < 0.6 ? 'MY DINNER!' : 'COME BACK HERE!', time, 1.0);
        events.push({ type: 'lunge' });
      }
    }
    // Knives, once the gate stage begins and he has a clear throw.
    if (stage >= 1 && gap > 150 && gap < 560) {
      f.knifeTimer -= dt;
      if (f.knifeTimer <= 0) {
        f.knifeTimer = KNIFE_EVERY_MIN + f.rng() * (KNIFE_EVERY_MAX - KNIFE_EVERY_MIN);
        events.push({ type: 'throw' });
      }
    }
    // Reaching a hiding spot the turkey is tucked into starts a search.
    // He stops a respectful distance short of the turkey itself, peering
    // at the cover — close enough to scare, never close enough to grab
    // a turkey that bolts the moment the search ends.
    if (turkey.hidden && turkey.hideItem && f.x + FARMER_W >= turkey.hideItem.x - 4) {
      f.state = 'search';
      f.searchTimer = SEARCH_TIME;
      f.searchItem = turkey.hideItem;
      if (f.x > TURKEY_X - 128) f.x = TURKEY_X - 128;
      setBubble(f, '?', time, SEARCH_TIME);
      events.push({ type: 'searchStart' });
    }
  }

  f.x += (pace - scroll) * dt;
  if (f.x > TURKEY_X - 30) f.x = TURKEY_X - 30; // he crowds, never passes
  f.runPhase += dt * (4 + Math.max(0, pace) * 0.045);

  if (!turkey.hidden && f.x + FARMER_W >= TURKEY_X + 14 && turkey.y > GROUND_Y - 60) {
    events.push({ type: 'grab' });
  }
  return events;
}

/** Where a thrown knife starts: the farmer's front hand. */
export function knifeSpawn(farmer) {
  return { x: farmer.x + FARMER_W + 6, y: GROUND_Y - 74 };
}

/** Step the flying knives. Returns knives that stuck into the ground. */
export function stepKnives(knives, dt) {
  const stuck = [];
  for (const k of knives) {
    k.vy += 950 * dt;
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.angle += 8.5 * dt;
    if (k.y >= GROUND_Y - 4) {
      k.y = GROUND_Y - 4;
      stuck.push(k);
    }
  }
  return stuck;
}

// ------------------------------------------------------------- particles
export function createParticles() {
  return { list: [] };
}

function add(p, kind, x, y, vx, vy, life, size, color, gravity = 0, spin = 0) {
  p.list.push({ kind, x, y, vx, vy, life, maxLife: life, size, color, gravity, spin, rot: 0 });
}

export function burstFeathers(p, x, y, n = 10) {
  const colors = ['#f3e3c2', '#e8d0a4', '#d98a33', '#ffffff'];
  for (let i = 0; i < n; i += 1) {
    const a = Math.random() * Math.PI * 2;
    const s = 40 + Math.random() * 130;
    add(p, 'feather', x, y, Math.cos(a) * s, Math.sin(a) * s - 60, 0.7 + Math.random() * 0.5, 5 + Math.random() * 5, colors[i % colors.length], 260, (Math.random() - 0.5) * 9);
  }
}

export function dustPuff(p, x, y, n = 5) {
  for (let i = 0; i < n; i += 1) {
    add(p, 'dust', x + (Math.random() - 0.5) * 22, y - Math.random() * 4, -30 - Math.random() * 50, -12 - Math.random() * 26, 0.4 + Math.random() * 0.3, 5 + Math.random() * 7, 'rgba(190,160,120,0.55)');
  }
}

export function cornSparkle(p, x, y) {
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    add(p, 'spark', x, y, Math.cos(a) * 66, Math.sin(a) * 66, 0.34, 3.4, '#ffd94d', 0);
  }
}

export function mudSplash(p, x, y) {
  for (let i = 0; i < 6; i += 1) {
    add(p, 'drop', x + (Math.random() - 0.5) * 26, y, (Math.random() - 0.5) * 70, -60 - Math.random() * 90, 0.42, 3 + Math.random() * 3, '#77552e', 620);
  }
}

export function escapeConfetti(p, x, y) {
  const colors = ['#d63c2f', '#f2c14e', '#5d9138', '#f3e3c2', '#b96a24'];
  for (let i = 0; i < 42; i += 1) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const s = 190 + Math.random() * 260;
    add(p, 'feather', x, y, Math.cos(a) * s, Math.sin(a) * s, 1 + Math.random() * 0.8, 5 + Math.random() * 6, colors[i % colors.length], 330, (Math.random() - 0.5) * 10);
  }
}

export function updateParticles(p, dt, scroll) {
  for (const it of p.list) {
    it.life -= dt;
    it.vy += it.gravity * dt;
    it.x += it.vx * dt - scroll * dt * 0.85;
    it.y += it.vy * dt;
    it.rot += it.spin * dt;
  }
  p.list = p.list.filter((it) => it.life > 0);
}

export function drawParticles(c, p) {
  for (const it of p.list) {
    const fade = Math.max(0, it.life / it.maxLife);
    c.save();
    c.globalAlpha = it.kind === 'dust' ? fade * 0.8 : fade;
    c.translate(it.x, it.y);
    c.rotate(it.rot);
    c.fillStyle = it.color;
    if (it.kind === 'feather') {
      c.beginPath();
      c.ellipse(0, 0, it.size, it.size * 0.45, 0, 0, Math.PI * 2);
      c.fill();
    } else if (it.kind === 'spark') {
      c.beginPath();
      c.moveTo(0, -it.size * 1.7);
      c.lineTo(it.size * 0.5, -it.size * 0.5);
      c.lineTo(it.size * 1.7, 0);
      c.lineTo(it.size * 0.5, it.size * 0.5);
      c.lineTo(0, it.size * 1.7);
      c.lineTo(-it.size * 0.5, it.size * 0.5);
      c.lineTo(-it.size * 1.7, 0);
      c.lineTo(-it.size * 0.5, -it.size * 0.5);
      c.closePath();
      c.fill();
    } else {
      c.beginPath();
      c.arc(0, 0, it.size, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
}
