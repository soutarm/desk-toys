// What the garden feels like: a tool being set down and lifted, and the weight of the rocks. The grain of the sand under a moving tool
// has to be faint, so it is only for the Android app, which can set how strong a buzz is.
// The garden raking itself is not felt.
import {clamp} from '../config.js';
import {state} from '../state.js';
import {breeze} from '../sim/breeze.js';
import {hands} from '../sim/hand.js';
import {rocks} from '../sim/rocks.js';
import {TOOLS} from '../sim/tools.js';
import {buzz, hasStrength} from './buzz.js';

// every: units of sand between one tick and the next. long: milliseconds. strong: 0 to 1
const GRAIN = {'wide-rake': {every: 5, long: 8, strong: .2}, 'fine-rake': {every: 2.6, long: 6, strong: .12}, stick: {every: 4, long: 8, strong: .17}, board: {every: 9, long: 6, strong: .07}, ball: {every: 16, long: 7, strong: .06}};
const GAP = .035, BRISK = 170;    // seconds between ticks at least, and units a second
const was = hands.map(() => null), taken = hands.map(() => false), carried = new Set();
let since = 0, falling = false;

export function feel(dt) {
  since += dt;
  hands.forEach((hand, i) => {
    if (hand.busy !== taken[i]) { taken[i] = hand.busy; if (hand.busy) buzz(10, .3); else buzz(7, .18); }       // down, and up again
    if (!hasStrength || !hand.busy || hand.lift > .25) { was[i] = null; return; }
    const before = was[i] ||= {x: hand.x, y: hand.y, owed: 0}, gone = Math.hypot(hand.x - before.x, hand.y - before.y), {every, long, strong} = GRAIN[TOOLS[hand.tool].id];
    before.x = hand.x; before.y = hand.y; before.owed += gone / every;
    if (before.owed < 1 || since < GAP) return;
    before.owed = -.3 * Math.random(); since = 0;               // sand is never quite regular
    buzz(long, strong * (.6 + .6 * Math.min(1, gone / Math.max(dt, .008) / BRISK)));
  });
  for (const rock of rocks) if (rock.held !== carried.has(rock)) {
    const size = clamp(rock.r / 9, .2, 1);
    if (rock.held) { carried.add(rock); if (state.busy) buzz(10, .25); } else { carried.delete(rock); buzz(14 + 20 * size, .4 + .5 * size); }
  }
  if (breeze.shaken > 0 && !falling) buzz(45, .5); falling = breeze.shaken > 0;
}
