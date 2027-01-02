// Three gears in a row, each turning the next. Turn any of them and they all go, with a click for every tooth. A flick sets them running and a tap gives them a push.
// They are a chain and not a ring: three gears that all touch each other cannot turn.
import {clamp} from '../config.js';
import {cling} from './ease.js';
import {note} from './events.js';

const TOOTH = .03, TAU = 2 * Math.PI;              // TOOTH: how much each tooth adds to the size of a gear. It has to be the same for all three, or they would not fit.
export const DEEP = .034;                           // how far a tooth stands out, and how far the gap beside it goes in
const gear = (teeth, x, y, way) => ({teeth, r: teeth * TOOTH, x, y, way, rest: 0});
const beside = (gear, teeth, angle) => { const d = (gear.teeth + teeth) * TOOTH; return [gear.x + d * Math.cos(angle), gear.y + d * Math.sin(angle)]; };
const FIRST = 1.012, SECOND = -0.908;                   // the way from each gear to the next
const large = gear(18, -0.297, -0.292, 1), medium = gear(12, ...beside(large, 12, FIRST), -1), small = gear(9, ...beside(medium, 9, SECOND), 1);
export const GEARS = [large, medium, small];
// Where each stands at the start, so that a tooth meets a gap
large.rest = FIRST; medium.rest = FIRST + Math.PI - Math.PI / medium.teeth;
small.rest = SECOND + Math.PI - (Math.PI - (SECOND - medium.rest) * medium.teeth) / small.teeth;

export const train = {at: 0, speed: 0};             // how many teeth have gone past, and how many a second
export const angleOf = gear => gear.rest + gear.way * TAU * cling(train.at, 1, .55) / gear.teeth;
const FASTEST = 110, DRAG = .5, RUB = 2.5, CATCH = 34, PUSH = 26;      // DRAG: share of the speed lost each second. RUB: what the axles take. CATCH: how hard it settles on a tooth.
const held = new Map();                             // for each finger, its gear, where it was last and how far it has gone
let tooth = 0, since = 0, quiet = 0;

export function press(x, y, id = 0) {
  const gear = GEARS.find(g => Math.hypot(x - g.x, y - g.y) < g.r + DEEP + .02); if (!gear) return false;
  held.set(id, {gear, last: Math.atan2(y - gear.y, x - gear.x), moved: 0}); quiet = 0; return true;
}
export function move(x, y, first, dt = 1 / 60, id = 0) {
  const finger = held.get(id); if (!finger) return; const {gear} = finger; if (Math.hypot(x - gear.x, y - gear.y) < gear.r * .25) return;      // too near the middle to say which way
  const angle = Math.atan2(y - gear.y, x - gear.x); let d = angle - finger.last; d -= Math.round(d / TAU) * TAU; finger.last = angle; finger.moved += Math.abs(d); quiet = 0;
  const teeth = d * gear.way * gear.teeth / TAU; train.at += teeth / held.size;           // shared, if there are two of them
  train.speed += (clamp(teeth / Math.max(dt, .004), -FASTEST, FASTEST) - train.speed) * .45;
}
export function release(id = 0) { if (held.get(id)?.moved < .06) train.speed += train.speed < 0 ? -PUSH : PUSH; held.delete(id); }

export function step(dt) {
  if (held.size) { quiet += dt; if (quiet > .05) train.speed *= Math.exp(-dt * 14); }
  else if (train.speed || train.at !== Math.round(train.at)) {
    for (let left = dt; left > 1e-6; left -= .004) {
      const t = Math.min(left, .004); train.speed = clamp(train.speed, -FASTEST, FASTEST) * Math.exp(-DRAG * t) - CATCH * Math.sin(TAU * train.at) * t;
      train.speed -= Math.sign(train.speed) * Math.min(Math.abs(train.speed), RUB * t); train.at += train.speed * t;
    }
    if (Math.abs(train.speed) < .3 && Math.abs(train.at - Math.round(train.at)) < .02) { train.at = Math.round(train.at); train.speed = 0; }
  }
  const now = Math.round(train.at); since += dt;
  if (now !== tooth) { tooth = now; if (since > .03) { since = 0; note('gear', clamp(.45 + Math.abs(train.speed) / 90, .45, 1), 0); } }       // at speed they run together into a purr
  return held.size > 0 || train.speed !== 0;
}
