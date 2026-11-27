// audio.js — every sound in Not on the Menu is synthesized with WebAudio:
// no audio files, nothing to load. A small sequencer loops a jaunty
// banjo-ish tune (square-wave plucks over a walking bass) while the
// one-shot effects — flap, corn, knife, thud, sting, fanfare — are
// built from oscillators and filtered noise on the spot.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = 0;
let nextNoteAt = 0;
let stepIndex = 0;

// A folk-chase loop in C: melody plucks (0 = rest) over a I–VI–IV–V bass.
const BPM = 132;
const EIGHTH = 60 / BPM / 2;
const MELODY = [
  523, 0, 659, 784, 0, 659, 587, 523,
  440, 0, 523, 587, 659, 0, 587, 0,
  698, 0, 659, 587, 523, 587, 659, 0,
  784, 659, 587, 392, 523, 0, 0, 0,
];
const BASS = [131, 110, 175, 196, 131, 110, 175, 196, 131, 110, 175, 196, 131, 110, 196, 196];

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  nextNoteAt = ctx.currentTime + 0.1;
}

export function setMuted(value) {
  muted = value;
  if (master && ctx) master.gain.setValueAtTime(muted ? 0 : 0.5, ctx.currentTime);
}

export function isMuted() {
  return muted;
}

/** Advance the music sequencer; call once a frame with the frame time. */
export function updateMusic(dt, playing) {
  if (!ctx || muted) return;
  musicTimer += dt;
  if (!playing) return;
  while (nextNoteAt < ctx.currentTime + 0.12) {
    scheduleStep(stepIndex, Math.max(nextNoteAt, ctx.currentTime));
    stepIndex = (stepIndex + 1) % MELODY.length;
    nextNoteAt += EIGHTH;
  }
}

function scheduleStep(index, at) {
  const note = MELODY[index];
  if (note) pluck(note, at, 0.16, 'square', 0.05);
  if (index % 2 === 0) pluck(BASS[(index / 2) | 0], at, 0.22, 'triangle', 0.11);
  if (index % 4 === 2) noiseHit(at, 0.03, 6000, 0.012); // a faint brush tick
}

function pluck(freq, at, dur, type, gain) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(amp).connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

function sweep(from, to, at, dur, type, gain) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), at + dur);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(amp).connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

function noiseHit(at, dur, cutoff, gain) {
  const len = Math.max(1, (dur * ctx.sampleRate) | 0);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(amp).connect(master);
  src.start(at);
}

function now() {
  return ctx ? ctx.currentTime : 0;
}

export const sfx = {
  jump() { if (ctx) sweep(320, 660, now(), 0.14, 'square', 0.06); },
  flap() { if (ctx) { noiseHit(now(), 0.16, 900, 0.12); sweep(500, 240, now(), 0.16, 'sine', 0.05); } },
  corn() { if (ctx) { pluck(880, now(), 0.09, 'sine', 0.09); pluck(1318, now() + 0.07, 0.12, 'sine', 0.09); } },
  hit() { if (ctx) { noiseHit(now(), 0.2, 500, 0.2); sweep(180, 60, now(), 0.22, 'sawtooth', 0.1); } },
  knifeThrow() { if (ctx) noiseHit(now(), 0.18, 3200, 0.07); },
  spotted() { if (ctx) { pluck(988, now(), 0.09, 'square', 0.08); pluck(988, now() + 0.12, 0.14, 'square', 0.08); } },
  search() { if (ctx) sweep(600, 900, now(), 0.18, 'sine', 0.05); },
  closeCall() { if (ctx) sweep(700, 1400, now(), 0.2, 'sine', 0.06); },
  stage() { if (ctx) { pluck(523, now(), 0.1, 'square', 0.07); pluck(659, now() + 0.09, 0.1, 'square', 0.07); pluck(784, now() + 0.16, 0.18, 'square', 0.07); } },
  caught() { if (ctx) { sweep(392, 98, now(), 0.7, 'sawtooth', 0.1); noiseHit(now() + 0.1, 0.3, 400, 0.15); } },
  escaped() {
    if (!ctx) return;
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((n, i) => pluck(n, now() + i * 0.11, 0.24, 'square', 0.08));
  },
  click() { if (ctx) pluck(700, now(), 0.05, 'square', 0.05); },
};
