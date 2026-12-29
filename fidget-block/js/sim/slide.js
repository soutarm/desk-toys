// Two sliders with magnetic stops. They cling to each stop, then jump to the next. The second has twice as many, for a lighter, quicker feel.
import {clamp} from '../config.js';
import {cling, spring} from './ease.js';
import {note} from './events.js';

export const TRACKS = [.36, -.36], STOPS = [5, 10], END = .62, KNOB = .2;          // for each: where its track is, and how many stops. END: how far it goes each way
export const GAPS = STOPS.map(count => 2 * END / (count - 1));
const stops = [1, 6];
export const sliders = stops.map((stop, i) => ({at: stop * GAPS[i] - END}));
const held = [null, null];                          // for each slider, the finger on it: {id, off, at}

export function press(x, y, id = 0) {
  const i = TRACKS.findIndex(track => Math.abs(y - track) < .28); if (i < 0 || Math.abs(x) > .95) return false;
  if (!held[i]) { held[i] = {id, off: Math.abs(x - sliders[i].at) < KNOB * 1.6 ? sliders[i].at - x : 0, at: 0}; move(x, y, true, 0, id); }
  return true;
}
export function move(x, y, first, dt, id = 0) { const finger = held.find(finger => finger?.id === id); if (finger) finger.at = clamp(x + finger.off, -END, END); }
export function release(id = 0) { held.forEach((finger, i) => { if (finger?.id === id) held[i] = null; }); }
export function step(dt) {
  let busy = held.some(Boolean);
  sliders.forEach((slider, i) => {
    const gap = GAPS[i], mine = held[i], rest = stops[i] * gap - END, to = mine ? cling(mine.at + END, gap, .95) - END : rest, near = mine ? Math.round((mine.at + END) / gap) : stops[i];
    if (near !== stops[i]) { stops[i] = near; note(i ? 'step' : 'snap', 1, near * gap - END); }
    if (spring(slider, to, dt, 2400, 58)) busy = true;
  });
  return busy;
}
