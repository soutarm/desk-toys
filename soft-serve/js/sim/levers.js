// The three levers. Each opens one colour for as long as it is held, and springs back. A quick tap leaves it open. Pull one further down and it pours faster.
import {clamp} from '../config.js';
import {spring} from './ease.js';
import {note} from './events.js';
import {room} from './place.js';

export const PLACES = room.levers;               // across the front of the machine
export const HALF = .75, OPEN = .3;                 // HALF: how far a press pulls one down, out of 1. OPEN: where it starts to pour
export const levers = PLACES.map(() => ({at: 0, speed: 0, down: false}));
const held = new Map();                             // for each finger, its lever and how far down it wants it

export function press(i, id = 0) { held.set(id, {i, to: HALF}); }
export function pull(further, id = 0) { const finger = held.get(id); if (finger) finger.to = clamp(HALF + further, 0, 1); }      // further: how far the finger has moved down since, out of 1
export function release(id = 0) { held.delete(id); }
export function stay(i) { const id = 'stay' + i; if (held.has(id)) held.delete(id); else press(i, id); }            // a tap leaves it down, until the next one
export const releaseAll = () => held.clear();
export const isHeld = i => [...held.values()].some(finger => finger.i === i);

// How much of each colour is coming, 0 to 1
export const pouring = () => levers.map(({at}) => clamp((at - OPEN) / (1 - OPEN), 0, 1));

export function step(dt) {
  let busy = false;
  levers.forEach((lever, i) => {
    let to = 0; for (const finger of held.values()) if (finger.i === i) to = Math.max(to, finger.to);
    if (spring(lever, to, dt, to ? 500 : 330, to ? 36 : 22)) busy = true;
    if (!lever.down && lever.at > OPEN) { lever.down = true; note('pull', 1, PLACES[i]); } else if (lever.down && lever.at < OPEN * .6) { lever.down = false; note('let', 1, PLACES[i]); }
  });
  return busy || held.size > 0;
}
