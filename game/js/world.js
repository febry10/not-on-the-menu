// world.js — the three stages of the escape and everything that scrolls
// toward the turkey: obstacle segments laid out as little set pieces
// (a fence with a corn arc over it, a mud puddle before a fence, a hiding
// haystack with a knife-hazard after it), so the run reads as designed
// moments instead of random litter. Segments get closer together and
// nastier from the farmyard to the kitchen.

import { ESCAPE_DISTANCE, GROUND_Y, STAGE_ENDS, VIEW_W } from './config.js';

/** A tiny deterministic RNG (mulberry32) so staged scenes repeat exactly. */
export function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function stageForDistance(metres) {
  if (metres < STAGE_ENDS[0]) return 0;
  if (metres < STAGE_ENDS[1]) return 1;
  return 2;
}

// width / hazard height per kind; hide kinds are cover the turkey ducks into.
export const KIND_INFO = {
  fence: { w: 48, h: 44, hazard: true },
  haybale: { w: 52, h: 50, hazard: true },
  crate: { w: 48, h: 92, hazard: true },
  barrel: { w: 48, h: 56, hazard: true },
  oven: { w: 92, h: 66, hazard: true },
  mud: { w: 150, h: 0, hazard: false },
  corn: { w: 26, h: 26, hazard: false },
  haystack: { w: 52, h: 106, hide: true },
  cornrow: { w: 56, h: 102, hide: true },
  table: { w: 116, h: 62, hide: true },
  pantry: { w: 64, h: 118, hide: true },
  window: { w: 100, h: 196, hazard: false },
};

const GROUND_CORN_Y = GROUND_Y - 26;

// Segment builders: each returns { length, items: [{kind, dx, cy?}] } where
// dx is measured from the segment's left edge. Corn floats at cy; the rest
// stand on the ground.
function seg(items, length) {
  return { items, length };
}
const cornGround = (dx) => ({ kind: 'corn', dx, cy: GROUND_CORN_Y });
const cornArc = (dx, lift) => ({ kind: 'corn', dx, cy: GROUND_CORN_Y - lift });

const SEGMENTS = [
  // ---- stage 0: the farmyard
  [
    (r) => seg([{ kind: 'fence', dx: 0 }], 48),
    (r) => seg([{ kind: 'fence', dx: 0 }, cornArc(6, 78), cornArc(44, 104), cornArc(82, 78)], 130),
    (r) => seg([{ kind: 'haybale', dx: 0 }, cornGround(90)], 140),
    (r) => seg([{ kind: 'mud', dx: 0 }, { kind: 'fence', dx: 190 }], 240),
    (r) => seg([{ kind: 'haystack', dx: 0 }, cornGround(84), cornGround(118)], 160),
    (r) => seg([{ kind: 'cornrow', dx: 0 }, { kind: 'fence', dx: 150 }], 200),
    (r) => seg([{ kind: 'fence', dx: 0 }, { kind: 'fence', dx: 118 }], 170),
    (r) => seg([cornGround(0), cornGround(36), cornGround(72), { kind: 'haybale', dx: 130 }], 190),
  ],
  // ---- stage 1: barnyard gate (crates, barrels, longer mud)
  [
    (r) => seg([{ kind: 'crate', dx: 0 }, cornArc(4, 118), cornArc(44, 132)], 120),
    (r) => seg([{ kind: 'barrel', dx: 0 }, { kind: 'fence', dx: 96 }], 150),
    (r) => seg([{ kind: 'cornrow', dx: 0 }, cornGround(96), { kind: 'haybale', dx: 170 }], 230),
    (r) => seg([{ kind: 'mud', dx: 0 }, { kind: 'haybale', dx: 210 }], 270),
    (r) => seg([{ kind: 'fence', dx: 0 }, { kind: 'fence', dx: 108 }, cornArc(50, 96)], 170),
    (r) => seg([{ kind: 'haystack', dx: 0 }, { kind: 'crate', dx: 140 }], 200),
    (r) => seg([{ kind: 'barrel', dx: 0 }, { kind: 'barrel', dx: 84 }, cornGround(140)], 190),
    (r) => seg([cornArc(0, 60), cornArc(38, 96), cornArc(76, 60), { kind: 'crate', dx: 150 }], 210),
  ],
  // ---- stage 2: the kitchen (ovens, tables to dive under, the pantry)
  [
    (r) => seg([{ kind: 'oven', dx: 0 }, cornArc(20, 110), cornArc(62, 124)], 150),
    (r) => seg([{ kind: 'table', dx: 0 }, cornGround(30), cornGround(66), cornGround(102)], 170),
    (r) => seg([{ kind: 'pantry', dx: 0 }, { kind: 'oven', dx: 130 }], 230),
    (r) => seg([{ kind: 'oven', dx: 0 }, { kind: 'fence', dx: 140 }], 200),
    (r) => seg([{ kind: 'table', dx: 0 }, { kind: 'oven', dx: 190 }], 290),
    (r) => seg([{ kind: 'oven', dx: 0 }, { kind: 'oven', dx: 150 }], 250),
    (r) => seg([cornGround(0), cornGround(36), { kind: 'pantry', dx: 90 }, cornArc(180, 90)], 230),
    (r) => seg([{ kind: 'fence', dx: 0 }, cornArc(48, 100), { kind: 'oven', dx: 120 }], 220),
  ],
];

const GAPS = [
  [320, 540], // stage 0 breathing room
  [275, 475],
  [265, 460],
];

export function createWorld() {
  return {
    items: [],
    distToNext: 420, // a calm opening stretch before the first fence
    finaleSpawned: false,
    scroll: 0,
  };
}

function spawnSegment(world, stage, rng) {
  const table = SEGMENTS[stage];
  const built = table[(rng() * table.length) | 0](rng);
  const baseX = VIEW_W + 60;
  for (const item of built.items) {
    const info = KIND_INFO[item.kind];
    world.items.push({
      kind: item.kind,
      x: baseX + item.dx,
      w: item.kind === 'mud' ? 130 + rng() * 70 : info.w,
      cy: item.cy ?? null,
      phase: rng() * Math.PI * 2,
      flameOffset: rng() * 3,
      taken: false,
    });
  }
  const [lo, hi] = GAPS[stage];
  world.distToNext = built.length + lo + rng() * (hi - lo);
}

/**
 * Scroll the world left by scrollDelta px and top it up with new segments.
 * Stops spawning normal segments once the escape window has been placed.
 */
export function updateWorld(world, scrollDelta, stage, distanceM, rng) {
  world.scroll += scrollDelta;
  for (const item of world.items) item.x -= scrollDelta;
  world.items = world.items.filter((item) => item.x + item.w > -80 && !item.taken);

  if (world.finaleSpawned) return;
  if (distanceM >= ESCAPE_DISTANCE - 40) {
    // The window: placed ahead so it arrives as the distance runs out.
    world.items.push({
      kind: 'window',
      x: VIEW_W + 60,
      w: KIND_INFO.window.w,
      cy: null,
      phase: 0,
      flameOffset: 0,
      taken: false,
    });
    world.finaleSpawned = true;
    return;
  }
  world.distToNext -= scrollDelta;
  if (world.distToNext <= 0) spawnSegment(world, stage, rng);
}

/** The oven's flame level 0..1 at time t: bursts up, dies down, repeats. */
export function ovenFlame(item, t) {
  const cycle = (t + item.flameOffset) % 3.0;
  if (cycle < 1.5) return Math.min(1, cycle / 0.25);           // flare up
  if (cycle < 1.9) return 1;                                    // full blaze
  return Math.max(0, 1 - (cycle - 1.9) / 0.3);                  // die down
}
