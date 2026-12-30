// What the garden feels like: the grain of the sand under a tool that somebody is holding, and the weight of the rocks.
// The garden raking itself is not felt.
import {clamp} from '../config.js';
import {state} from '../state.js';
import {breeze} from '../sim/breeze.js';
import {hands} from '../sim/hand.js';
import {rocks} from '../sim/rocks.js';
import {TOOLS} from '../sim/tools.js';
import {buzz, hasStrength} from './buzz.js';

// every: units of sand between one tick and the next. long: milliseconds. strong: 0 to 1.
// brief: how long instead where the strength cannot be set. The motor hardly gets going in that time, and there are half as many.
const GRAIN = {'wide-rake': {every: 5, long: 8, strong: .2, brief: 3}, 'fine-rake': {every: 2.6, long: 6, strong: .12, brief: 2}, stick: {every: 4, long: 8, strong: .17, brief: 3}, board: {every: 9, long: 6, strong: .07, brief: 2}, ball: {every: 16, long: 7, strong: .06, brief: 2}};
const GAP = .035, BRISK = 170;    // seconds between ticks at least, and units a second
const was = hands.map(() => null), carried = new Set();
let since = 0, falling = false;

export function feel(dt) {
  since += dt;
  hands.forEach((hand, i) => {
    if (!hand.busy || hand.lift > .25) { was[i] = null; return; }
    const before = was[i] ||= {x: hand.x, y: hand.y, owed: 0}, gone = Math.hypot(hand.x - before.x, hand.y - before.y), {every, long, strong, brief} = GRAIN[TOOLS[hand.tool].id];
    before.x = hand.x; before.y = hand.y; before.owed += gone / every / (hasStrength ? 1 : 2);
    if (before.owed < 1 || since < GAP) return;
    before.owed = -.3 * Math.random(); since = 0;               // sand is never quite regular
    buzz(hasStrength ? long : brief, strong * (.6 + .6 * Math.min(1, gone / Math.max(dt, .008) / BRISK)));
  });
  for (const rock of rocks) if (rock.held !== carried.has(rock)) {
    const size = clamp(rock.r / 9, .2, 1);
    if (rock.held) { carried.add(rock); if (state.busy) buzz(10, .25); } else { carried.delete(rock); buzz(14 + 20 * size, .4 + .5 * size); }
  }
  if (breeze.shaken > 0 && !falling) buzz(45, .5); falling = breeze.shaken > 0;
}
