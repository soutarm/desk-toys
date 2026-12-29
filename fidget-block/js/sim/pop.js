// Nine bubbles. Slide a finger over them to pop them. When the last one goes, they all come back in a wave.
import {spring} from './ease.js';
import {note} from './events.js';

export const RADIUS = .225, GAP = .56;
export const bubbles = Array.from({length: 9}, (_, i) => ({x: (i % 3 - 1) * GAP, y: (1 - Math.floor(i / 3)) * GAP, popped: false, at: 1}));       // at: 1 up, 0 flat
const down = new Set();                             // the fingers on them
let back = 0;

export function press(x, y, id = 0) { if (!bubbles.some(b => Math.hypot(x - b.x, y - b.y) < RADIUS + .05)) return false; down.add(id); move(x, y, true, 0, id); return true; }
export function move(x, y, first, dt, id = 0) {
  if (!down.has(id) || back) return;
  const bubble = bubbles.find(b => Math.hypot(x - b.x, y - b.y) < RADIUS * (first ? 1.2 : .8)); if (!bubble || bubble.popped && !first) return;
  bubble.popped = !bubble.popped; note(bubble.popped ? 'pop' : 'unpop', 1, bubble.x);
  if (bubbles.every(b => b.popped)) back = .001;
}
export function release(id = 0) { down.delete(id); }
export function step(dt) {
  if (back) {
    back += dt; bubbles.forEach((b, i) => { if (b.popped && back > .55 + (i % 3 + Math.floor(i / 3)) * .09) { b.popped = false; note('unpop', .7, b.x); } });
    if (bubbles.every(b => !b.popped)) back = 0;
  }
  return bubbles.map(b => spring(b, b.popped ? 0 : 1, dt, 1500, 40)).some(Boolean) || back > 0;
}
