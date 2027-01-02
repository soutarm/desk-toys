// The belt. It can be pushed as far as you like: there is always an empty cone further to the left, and everything that has been made goes off to the right. Left alone it stops with a cone under the nozzle, unless something is pouring.
import {clamp} from '../config.js';
import {spring} from './ease.js';
import {note} from './events.js';
import {cream, slideDesk} from './cream.js';
import {STEP} from './place.js';

export const belt = {at: 0, speed: 0, to: 0, dragging: false, loose: false};      // at: how far it has been moved to the right. loose: it stays where it was left
const ENOUGH = .24;                                         // how much of the way to the next cone a slow swipe has to go
let shift = 0;
// How far it can go back: to the oldest cone that has anything on it
function back() { let most = -Infinity; for (let i = 0; i < cream.n; i++) if (cream.still[i] === 1 && cream.at[i * 3] > most) most = cream.at[i * 3]; return most === -Infinity ? Math.round(belt.at / STEP) * STEP : -Math.round(most / STEP) * STEP; }
const move = to => { const d = to - belt.at; if (!d) return; belt.at = to; slideDesk(d); };
export function grab() { belt.dragging = true; belt.speed = 0; shift = belt.at; }
export function drag(x) { if (!belt.dragging) return; const to = shift + x, least = back(); move(to < least ? least - .3 * (1 - Math.exp((to - least) * 2)) : to); }
export function drop(speed, pouring) {
  if (!belt.dragging) return; belt.dragging = false; belt.speed = clamp(speed, -16, 16); belt.loose = pouring && Math.abs(speed) < 1.5; if (belt.loose) { belt.speed = 0; return; }
  const from = Math.round(shift / STEP), gone = belt.at - shift, flick = Math.abs(speed) > 1.2 ? Math.sign(speed) : Math.abs(gone) > STEP * ENOUGH ? Math.sign(gone) : 0, far = Math.round((belt.at + belt.speed * .16) / STEP); settle(flick && far === from ? from + flick : far);
}
export function push(way) { settle(Math.round((belt.dragging ? belt.at : belt.to) / STEP) + way); note('roll', 1, 0); }
function settle(k) { belt.loose = false; belt.to = Math.max(k * STEP, back()); }
export function step(dt, pouring) {
  if (belt.dragging) return true; if (belt.loose) { if (pouring) return false; settle(Math.round(belt.at / STEP)); }
  const thing = {at: belt.at, speed: belt.speed}, far = Math.abs(belt.at - belt.to), moving = spring(thing, belt.to, dt, 80, 17); belt.speed = thing.speed; move(thing.at);
  if (far > .03 && Math.abs(belt.at - belt.to) <= .03) note('dock', 1, 0); return moving;
}
