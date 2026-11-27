// input.js — keyboard and mouse for the turkey: jump/flap, duck/hide,
// pause and mute, plus the "press" that starts and restarts a run.
// Held state lives here; one-shot presses are queued so a fixed-step
// simulation never misses a tap that fell between two frames.

const held = { jump: false, duck: false };
const presses = [];
let pausePressed = false;
let mutePressed = false;
let anyPressed = false;

const JUMP_CODES = new Set(['Space', 'ArrowUp', 'KeyW']);
const DUCK_CODES = new Set(['ArrowDown', 'KeyS']);

export function bindInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (JUMP_CODES.has(event.code)) {
      if (!held.jump) presses.push('jump');
      held.jump = true;
      anyPressed = true;
      event.preventDefault();
    } else if (DUCK_CODES.has(event.code)) {
      held.duck = true;
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      pausePressed = true;
    } else if (event.code === 'KeyM') {
      mutePressed = true;
    } else if (event.code === 'Enter' || event.code === 'KeyR') {
      presses.push('confirm');
      anyPressed = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (JUMP_CODES.has(event.code)) held.jump = false;
    if (DUCK_CODES.has(event.code)) held.duck = false;
  });
  const pressAt = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    presses.push({
      kind: 'tap',
      x: ((clientX - rect.left) / rect.width) * 960,
      y: ((clientY - rect.top) / rect.height) * 540,
    });
    anyPressed = true;
  };
  canvas.addEventListener('pointerdown', (event) => pressAt(event.clientX, event.clientY));
}

/** Take the next queued one-shot press ('jump', 'confirm', or a tap), or null. */
export function takePress() {
  return presses.length > 0 ? presses.shift() : null;
}

export function duckHeld() {
  return held.duck;
}

export function takePausePress() {
  const was = pausePressed;
  pausePressed = false;
  return was;
}

export function takeMutePress() {
  const was = mutePressed;
  mutePressed = false;
  return was;
}

/** True once, for the first input of the page (audio needs a gesture). */
export function takeAnyPress() {
  const was = anyPressed;
  anyPressed = false;
  return was;
}

/** Test hook: forget every held key and queued press. */
export function resetInput() {
  held.jump = false;
  held.duck = false;
  presses.length = 0;
  pausePressed = false;
  mutePressed = false;
  anyPressed = false;
}
