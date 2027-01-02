// The block: which side faces you, and turning it. It rolls over one edge at a time, left, right, up or down.
import {clamp} from '../config.js';
import {spring} from './ease.js';
import {hide, note} from './events.js';
import * as click from './click.js';
import * as pop from './pop.js';
import * as spin from './spin.js';
import * as turn from './turn.js';
import * as gears from './gears.js';
import * as slide from './slide.js';

// Each side: what is on it, and its right, up and outward directions on the block
export const SIDES = [
  {name: 'Click', play: click, right: [1, 0, 0], up: [0, 1, 0], out: [0, 0, 1]},
  {name: 'Gears', play: gears, right: [0, 0, -1], up: [0, 1, 0], out: [1, 0, 0]},
  {name: 'Spin', play: spin, right: [-1, 0, 0], up: [0, 1, 0], out: [0, 0, -1]},
  {name: 'Slide', play: slide, right: [0, 0, 1], up: [0, 1, 0], out: [-1, 0, 0]},
  {name: 'Pop', play: pop, right: [1, 0, 0], up: [0, 0, -1], out: [0, 1, 0]},
  {name: 'Turn', play: turn, right: [1, 0, 0], up: [0, 0, 1], out: [0, -1, 0]}
];
const QUARTER = Math.PI / 2;
export const block = {rest: [1, 0, 0, 0, 1, 0, 0, 0, 1], way: 'y', at: 0, speed: 0, to: 0, dragging: false};      // rest: how it last sat, as rows. at: how far it has turned since, about x or y

export function about(way, a) { const c = Math.cos(a), s = Math.sin(a); return way === 'y' ? [c, 0, s, 0, 1, 0, -s, 0, c] : [1, 0, 0, 0, c, -s, 0, s, c]; }
export const times = (a, b) => [0, 1, 2].flatMap(i => [0, 1, 2].map(j => a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]));
export const apply = (m, [x, y, z]) => [0, 3, 6].map(i => m[i] * x + m[i + 1] * y + m[i + 2] * z);
export const undo = (m, [x, y, z]) => [0, 1, 2].map(i => m[i] * x + m[i + 3] * y + m[i + 6] * z);
export const facing = () => times(about(block.way, block.at), block.rest);
export const lift = () => Math.abs(Math.sin(block.at)) + Math.abs(Math.cos(block.at)) - 1;     // it rides up on its edge
export const frontSide = () => { const m = facing(); return SIDES.reduce((best, side) => apply(m, side.out)[2] > apply(m, best.out)[2] ? side : best); };
export const turning = () => block.dragging || Math.abs(block.at - block.to) > .05;

// The side it will be showing once it settles
export const nextSide = () => { const m = times(about(block.way, block.to), block.rest); return SIDES.find(side => apply(m, side.out)[2] > .9); };

function settle() {                                  // makes a finished turn the new resting place, with no rounding left over
  const turns = Math.round(block.at / QUARTER); block.rest = times(about(block.way, turns * QUARTER), block.rest).map(Math.round); block.at -= turns * QUARTER; block.to -= turns * QUARTER;
}
export function rollOver(way, quarters) {            // way: 'y' turns it left or right, 'x' up or down
  if (block.dragging) return;
  if (way !== block.way) { block.at = block.to; settle(); block.at = block.to = block.speed = 0; block.way = way; }
  block.to = clamp(block.to + quarters * QUARTER, -4 * QUARTER, 4 * QUARTER);
}
export function grab(way) { block.at = block.to; settle(); block.at = block.to = block.speed = 0; block.way = way; block.dragging = true; }
export function drag(angle) { if (block.dragging) block.at = clamp(angle, -QUARTER * 1.15, QUARTER * 1.15); }
export function drop(speed) {                        // speed: how fast it was being turned, in radians a second
  if (!block.dragging) return;
  block.dragging = false; block.speed = clamp(speed, -9, 9); block.to = clamp(Math.round((block.at + clamp(speed, -9, 9) * .16) / QUARTER), -1, 1) * QUARTER;
}
export function step(dt) {
  let busy = block.dragging;
  if (!block.dragging) {
    const before = Math.abs(block.at - block.to), moved = spring(block, block.to, dt, 170, 21); busy = moved;
    if (before > .06 && Math.abs(block.at - block.to) <= .06) note('land', 1, 0);
    if (!moved && block.at) settle();
  }
  const front = frontSide();
  for (const side of SIDES) { hide(side !== front); if (side.play.step(dt)) busy = true; }
  hide(false);
  return busy;
}
