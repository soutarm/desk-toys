// What comes out of the nozzle. It falls for a moment before it lands, so what lands now is what came out a little while ago, and letting go leaves a last piece in the air.
import {clamp} from '../config.js';
import {note} from './events.js';
import {pouring} from './levers.js';
import {THICK, begin, finish, lay} from './swirl.js';

export const NOZZLE = 2.6, EDGE = 1.26, TOP = .29;   // how high the end of the nozzle, the edge of the cone and the top of the belt are
export const SIDE = .7;                             // the side of the cone it lands on, as seen from above
const FALL = 3.2, SPEED = 1.2;                      // how fast it falls, and how fast the rope is laid at full flow
const past = [];                                    // [time, flow, shares]: what was coming out at each moment
export const cone = {turn: 0, spin: 0};             // how the one under the nozzle is turned
let clock = 0, flow = 0, shares = [1, 0, 0], stopped = 0;

export const falling = () => past.some(([, flow]) => flow > 0);
export const flowing = () => flow;
function wasAt(time) { let now = past[0]; for (const then of past) { if (then[0] > time) break; now = then; } return now && time >= past[0][0] ? now : [time, 0, shares]; }
export const landing = swirl => { const out = swirl.laying ? swirl.out : 0; return [Math.cos(SIDE) * out, EDGE + swirl.high + THICK * .4, Math.sin(SIDE) * out]; };

// The rope in the air, as [how far down, how thick, colours] from the nozzle to where it lands
export function strand(swirl, n) {
  const long = NOZZLE - landing(swirl)[1];
  return Array.from({length: n}, (_, i) => { const down = long * i / (n - 1), [, flow, shares] = wasAt(clock - down / FALL); return [down / long, flow > 0 ? .088 + .016 * flow - .02 * down / long : 0, shares]; });
}

// ready: there is a cone under the nozzle
export function step(dt, swirl, ready) {
  clock += dt; const open = pouring(), most = Math.max(...open), total = open[0] + open[1] + open[2], before = flow;
  flow = ready && !swirl.full ? clamp(most * 1.15, 0, 1) : 0; if (flow < .03) flow = 0;
  if (flow) { const t = before ? 1 - Math.exp(-dt * 14) : 1; shares = shares.map((was, i) => was + (open[i] / total - was) * t); }
  if (before && !flow) stopped = clock;
  past.push([clock, flow, shares]);
  const long = NOZZLE - landing(swirl)[1], time = clock - long / FALL; while (past.length > 2 && past[1][0] < time - .1) past.shift();

  const [, landed, colours] = wasAt(time);
  if (landed > 0 && ready) {
    if (!swirl.laying) { begin(swirl, SIDE - cone.turn); note('plop', swirl.rings ? .5 : 1, 0); }
    const round = lay(swirl, landed * SPEED * dt, colours, flow ? Infinity : Math.max(0, stopped - time) * landed * SPEED); cone.turn -= round; cone.spin = -round / dt;
  } else {
    if (swirl.laying) finish(swirl);
    cone.spin *= Math.exp(-dt * 2.6); if (Math.abs(cone.spin) < .02) cone.spin = 0; cone.turn += cone.spin * dt;            // it runs on for a moment
  }
  return flow > 0 || falling() || cone.spin !== 0;
}
export function clear() { past.length = 0; flow = 0; }
