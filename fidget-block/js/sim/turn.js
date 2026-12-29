// A dial with magnetic notches
import {cling, spring} from './ease.js';
import {note} from './events.js';

export const NOTCHES = 20, REACH = .74, NOTCH = 2 * Math.PI / NOTCHES;
export const dial = {at: 0};                         // radians
let held = false, last = 0, finger = 0, notch = 0;

export function press(x, y) { if (Math.hypot(x, y) > REACH + .08) return false; held = true; last = Math.atan2(y, x); finger = notch * NOTCH; return true; }
export function move(x, y) {
  if (!held || Math.hypot(x, y) < .1) return;
  const angle = Math.atan2(y, x); let d = angle - last; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; last = angle; finger += d;
}
export function release() { held = false; }
export function step(dt) {
  const to = held ? cling(finger, NOTCH, .93) : notch * NOTCH, near = Math.round((held ? finger : to) / NOTCH);
  if (near !== notch) { notch = near; note('notch', .8, 0); }
  return spring(dial, to, dt, 3200, 72) || held;
}
