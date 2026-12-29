// A rocker, which goes down at the end that is pressed, and two buttons: one that springs back, one that stays down until it is pressed again
import {spring} from './ease.js';
import {note} from './events.js';

export const ROCKER = {x: -.4, y: 0, wide: .3, high: .62};                // half sizes
export const BUTTONS = [{x: .42, y: .4, r: .29}, {x: .42, y: -.4, r: .29}];
export const rocker = {on: false, at: -1}, buttons = [{at: 0}, {at: 0, stays: false}];    // at: rocker -1 bottom end down to 1 top end down, button 0 out to 1 in
const held = new Map();                              // for each finger, the button it is on, or the rocker
const on = i => [...held.values()].includes(i);

// Rolling a finger from one end to the other rocks it too. Pressing the end that is already down does nothing.
function rock(y, slack) { const up = rocker.on ? y > ROCKER.y - slack : y > ROCKER.y + slack; if (up !== rocker.on) { rocker.on = up; note('rocker', 1, ROCKER.x); } }

export function press(x, y, id = 0) {
  if (Math.abs(x - ROCKER.x) < ROCKER.wide + .06 && Math.abs(y - ROCKER.y) < ROCKER.high + .06) { held.set(id, 'rocker'); rock(y, 0); return true; }
  const i = BUTTONS.findIndex(b => Math.hypot(x - b.x, y - b.y) < b.r + .07);
  if (i < 0) return false;
  if (!on(i)) note('down', 1, x);
  held.set(id, i); return true;
}
export function move(x, y, first, dt, id = 0) { if (held.get(id) === 'rocker') rock(y, .12); }
export function release(id = 0) {
  const i = held.get(id); held.delete(id);
  if (!BUTTONS[i] || on(i)) return;                  // someone else is still pressing it
  if (i === 1) buttons[1].stays = !buttons[1].stays;
  note('up', i && buttons[1].stays ? .5 : .8, BUTTONS[i].x);
}
export function step(dt) {
  const a = spring(rocker, rocker.on ? 1 : -1, dt, 2600, 62), b = spring(buttons[0], on(0) ? 1 : 0, dt, 2600, 70), c = spring(buttons[1], on(1) ? 1 : buttons[1].stays ? .62 : 0, dt, 2600, 70);
  return a || b || c;
}
