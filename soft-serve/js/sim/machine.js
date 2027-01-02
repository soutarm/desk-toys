// Everything that moves, one step at a time
import {belt, ready, step as stepBelt} from './belt.js';
import * as levers from './levers.js';
import * as pour from './pour.js';

let under = null;
export function step(dt) {
  const busy = [stepBelt(dt), levers.step(dt)];
  if (belt.swirl !== under) { under = belt.swirl; pour.clear(); pour.cone.turn = under.turn; pour.cone.spin = 0; }
  busy.push(pour.step(dt, belt.swirl, ready())); belt.swirl.turn = pour.cone.turn; return busy.some(Boolean);
}
