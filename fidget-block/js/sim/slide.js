// Two sliders with magnetic stops. They cling to each stop, then jump to the next. The second has twice as many, for a lighter, quicker feel.
import {clamp} from '../config.js';
import {cling, spring} from './ease.js';
import {note} from './events.js';

export const TRACKS = [.36, -.36], STOPS = [5, 10], END = .62, KNOB = .2;          // for each: where its track is, and how many stops. END: how far it goes each way
export const GAPS = STOPS.map(count => 2 * END / (count - 1));
const stops = [1, 6];
export const sliders = stops.map((stop, i) => ({at: stop * GAPS[i] - END}));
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
    const gap = GAPS[i], mine = i === held, rest = stops[i] * gap - END, to = mine ? cling(finger + END, gap, .95) - END : rest, near = mine ? Math.round((finger + END) / gap) : stops[i];
    if (near !== stops[i]) { stops[i] = near; note(i ? 'step' : 'snap', 1, near * gap - END); }
    if (spring(slider, to, dt, 2400, 58)) busy = true;
  });
  return busy;
}
