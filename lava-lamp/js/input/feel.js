// What the lamp feels like: a soft pulse when a blob that somebody is playing with splits or joins another. Otherwise nothing: it is the calm one.
import {clamp} from '../config.js';
import {state} from '../state.js';
import {buzz} from './buzz.js';

const PLAYING = 1, GAP = .15;     // seconds
let theirs = 0, since = 0;

export function feel(dt, events) {
  theirs = state.fingers.some(({on}) => on) ? PLAYING : theirs - dt; since += dt;
  if (theirs <= 0 || since < GAP || !events.length) return;
  const size = clamp(Math.max(...events.map(event => event.size)) / 90, .1, 1); since = 0;
  if (events.some(({kind}) => kind === 'join')) buzz(14, .18 + .25 * size); else buzz(9, .14 + .18 * size);
}
