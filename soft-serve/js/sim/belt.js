// The belt. Empty cones wait on the left, and the ones that have been made stand on the right, the newest first. Push it right and a fresh cone
// takes the place of the one under the nozzle. Push it left and the last one comes back.
import {clamp} from '../config.js';
import {spring} from './ease.js';
import {note} from './events.js';
import {fresh} from './swirl.js';

export const STEP = .93, KEEP = 3;                  // STEP: from one cone to the next. KEEP: how many made ones it remembers
// at: how far the row has been moved. left: made ones that have been pushed back among the empty ones. right: the made ones. ran: how far the belt has gone in all
export const belt = {at: 0, speed: 0, to: 0, dragging: false, swirl: fresh(), left: [], right: [], ran: 0, changed: 0};
let shift = 0;
export const ready = () => !belt.dragging && Math.abs(belt.at) < .05 && !belt.to;
export const can = way => way > 0 ? belt.swirl.rings > 0 : belt.right.length > 0;      // there is no need to swap an empty cone for another, and nothing to bring back at first

export function grab() { if (belt.to) arrive(); belt.dragging = true; shift = belt.at; }
export function drag(x) {
  if (!belt.dragging) return; let to = clamp(shift + x, -STEP * 1.1, STEP * 1.1); if (to && !can(Math.sign(to))) to = Math.sign(to) * .16 * (1 - Math.exp(-Math.abs(to) * 3));      // it only gives a little
  belt.ran += to - belt.at; belt.at = to;
}
export function drop(speed) {
  if (!belt.dragging) return; belt.dragging = false; const going = belt.at + clamp(speed, -9, 9) * .1, way = Math.sign(going);
  if (Math.abs(going) > STEP * .4 && can(way)) { belt.speed = clamp(speed, -9, 9); push(way); } else belt.speed = 0;
}
export function push(way) {
  if (belt.to) arrive(); if (!can(way)) { belt.speed = way * 2.4; note('roll', .5, 0); return; }
  belt.to = way * STEP; note('roll', 1, 0);
}
function arrive() {                                  // the next one is under the nozzle now
  const way = Math.sign(belt.to), was = belt.swirl;
  if (way > 0) { belt.right.unshift(was); belt.right.length = Math.min(belt.right.length, KEEP); belt.swirl = belt.left.shift() || fresh(); } else { if (was.rings) belt.left.unshift(was); belt.left.length = Math.min(belt.left.length, KEEP); belt.swirl = belt.right.shift(); }
  belt.at -= belt.to; belt.to = 0; belt.changed++;
}
export function step(dt) {
  if (belt.dragging) return true;
  const was = belt.at, moving = spring(belt, belt.to, dt, belt.to ? 90 : 150, belt.to ? 17 : 20); belt.ran += belt.at - was;
  if (belt.to && Math.abs(belt.at - belt.to) < .01 && Math.abs(belt.speed) < .3) { arrive(); note('dock', 1, 0); belt.at = 0; belt.speed = 0; }
  return moving || !!belt.to;
}
// Every cone there is to see, as [where, swirl or null, size]. The furthest ones grow and shrink as they come and go.
export function row() {
  const list = [[belt.at, belt.swirl, 1]], share = belt.at / STEP;
  for (let k = 1; k <= KEEP + 1; k++) {
    const last = k > KEEP; if (!last || share > 0) list.push([belt.at - k * STEP, belt.left[k - 1] || null, last ? Math.min(1, share) : k === KEEP && share < 0 ? 1 + Math.max(-1, share) : 1]);
    const made = belt.right[k - 1]; if (made) list.push([belt.at + k * STEP, made, k === KEEP && share > 0 ? 1 - Math.min(1, share) : 1]);
  }
  return list.filter(([, , size]) => size > .01);
}
