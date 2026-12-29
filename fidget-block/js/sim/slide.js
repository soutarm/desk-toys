// Two sliders with magnetic stops. They cling to each stop, then jump to the next.
import {clamp} from '../config.js';
import {cling, spring} from './ease.js';
import {note} from './events.js';

export const TRACKS = [.36, -.36], STOPS = 5, GAP = .31, KNOB = .2;                // where each track is, and how far apart the stops are
export const sliders = [{at: -GAP}, {at: GAP}];
const stops = [1, 3], END = GAP * (STOPS - 1) / 2;
let held = -1, off = 0, finger = 0;

export function press(x, y) {
  held = TRACKS.findIndex(track => Math.abs(y - track) < .28); if (held < 0 || Math.abs(x) > .95) { held = -1; return false; }
  off = Math.abs(x - sliders[held].at) < KNOB * 1.6 ? sliders[held].at - x : 0; move(x, y); return true;
}
export function move(x) { if (held >= 0) finger = clamp(x + off, -END, END); }
export function release() { held = -1; }
export function step(dt) {
  let busy = held >= 0;
  sliders.forEach((slider, i) => {
    const mine = i === held, rest = stops[i] * GAP - END, to = mine ? cling(finger + END, GAP, .95) - END : rest, near = mine ? Math.round((finger + END) / GAP) : stops[i];
    if (near !== stops[i]) { stops[i] = near; note('snap', 1, near * GAP - END); }
    if (spring(slider, to, dt, 2400, 58)) busy = true;
  });
  return busy;
}
