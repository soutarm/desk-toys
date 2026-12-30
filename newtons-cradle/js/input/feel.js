// What the cradle feels like: a crisp tick for each knock. Left to swing by itself on auto, it soon goes quiet in the hand.
import {holding} from '../sim/cradle.js';
import {buzz} from './buzz.js';

const FADES = 10;                 // seconds after it was last touched
let theirs = 0, had = false, level = 0;

export function feel(dt, knocks, lean, auto) {
  const has = holding(), tipped = Math.abs(lean - level) > .03; level += (lean - level) * Math.min(1, dt * 2);
  if (has && !had) buzz(8, .15); had = has;
  theirs = has || tipped || !auto ? 1 : Math.max(0, theirs - dt / FADES);
  const hard = Math.min(1, Math.max(0, ...knocks.map(knock => knock.hard))) * theirs;
  if (hard > .05) buzz(6 + 9 * hard, .1 + .85 * hard);
}
