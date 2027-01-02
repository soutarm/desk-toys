// Fingers and mouse. Holding a lever pours, and several can be held at once. A swipe to the right brings a fresh cone, and one to the left brings the last one back. So do the arrow keys and buttons, and 1, 2 and 3 are the levers.
import {state} from '../state.js';
import {onScreen, perPixel} from '../frame.js';
import {gripAt} from '../render/parts.js';
import {belt, drag, drop, grab, push} from '../sim/belt.js';
import * as levers from '../sim/levers.js';

const canvas = document.getElementById('machine'), START = 8, NEAR = .34, LEAST = 34;         // START: pixels before a swipe counts. NEAR and LEAST: how close to a knob counts as on it, in the machine's own size and in pixels
const fingers = new Map();                               // for each finger on a lever, where it began
let sliding = null;                                      // the one finger moving the belt: {id, x, last, time, speed, going}

// The lever under a finger. Each can be caught where it stands now, or anywhere along its way down.
function leverAt(x, y) {
  const reach = Math.max(LEAST, NEAR / perPixel(state.view)); let best = reach, found = -1;
  levers.PLACES.forEach((_, i) => { for (const at of [levers.levers[i].at, 0, .4]) { const [a, b] = onScreen(state.view, gripAt(i, at)), d = Math.hypot(x - a, y - b); if (d < best) { best = d; found = i; } } }); return found;
}
export function initTouch(onPress) {
  // Holding a finger still would make the phone give a long press buzz of its own
  canvas.addEventListener('touchstart', e => e.preventDefault(), {passive: false}); canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (!state.view || e.button) return;
    onPress(); const id = e.pointerId, i = leverAt(e.offsetX, e.offsetY);
    if (i >= 0) { canvas.setPointerCapture(id); fingers.set(id, e.offsetY); levers.press(i, id); canvas.classList.add('holding'); return; }
    if (!sliding && !fingers.size) { canvas.setPointerCapture(id); sliding = {id, x: e.offsetX, last: e.offsetX, time: e.timeStamp, speed: 0}; }        // never while someone is pouring
  };
  canvas.onpointermove = e => {
    if (fingers.has(e.pointerId)) { levers.pull((e.offsetY - fingers.get(e.pointerId)) * perPixel(state.view) * .55, e.pointerId); return; }
    if (e.pointerId !== sliding?.id) return;
    if (!sliding.going) { if (Math.abs(e.offsetX - sliding.x) < START) return; sliding.going = true; sliding.x = e.offsetX; grab(); }
    const size = perPixel(state.view), dt = Math.max((e.timeStamp - sliding.time) / 1000, .004); sliding.speed += ((e.offsetX - sliding.last) * size / dt - sliding.speed) * .5; sliding.last = e.offsetX; sliding.time = e.timeStamp; drag((e.offsetX - sliding.x) * size);
  };
  canvas.onpointerup = canvas.onpointercancel = e => {
    if (fingers.delete(e.pointerId)) { levers.release(e.pointerId); if (!fingers.size) canvas.classList.remove('holding'); }
    else if (e.pointerId === sliding?.id) { if (sliding.going) drop(e.timeStamp - sliding.time > 80 ? 0 : sliding.speed); sliding = null; }
  };
  const slide = way => { onPress(); if (!fingers.size && !belt.dragging) push(way); };
  for (const button of document.querySelectorAll('#arrows button')) button.onclick = () => slide(button.dataset.way === 'left' ? -1 : 1);
  const keys = {1: 0, 2: 1, 3: 2};
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT' || e.target.role === 'radio') return;               // the browser's own shortcuts, and things in Settings
    if (e.key in keys) { if (!e.repeat) { onPress(); levers.press(keys[e.key], 'key' + e.key); } return; }
    const way = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (way && !e.repeat) { e.preventDefault(); slide(way); }
  });
  addEventListener('keyup', e => { if (e.key in keys) levers.release('key' + e.key); });
  // Buttons that only the keyboard and screen readers find: each holds its lever until it is pressed again
  [...document.querySelectorAll('#levers button')].forEach((button, i) => { button.onclick = () => { const on = button.getAttribute('aria-pressed') !== 'true'; button.setAttribute('aria-pressed', on); if (on) levers.press(i, 'button' + i); else levers.release('button' + i); }; });
  const letGo = () => { levers.releaseAll(); fingers.clear(); canvas.classList.remove('holding'); for (const button of document.querySelectorAll('#levers button')) button.setAttribute('aria-pressed', false); };
  addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo);              // nobody is holding anything any more
}
