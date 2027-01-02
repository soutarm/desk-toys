// What comes out of the nozzle. The nozzle goes round in a circle as it pours, so that left alone it winds a swirl: first filling the cone, then going up and in to a point. After that it pours straight down.
import {clamp} from '../config.js';
import {LINK, add, cream, pileAt} from './cream.js';
import {pouring} from './levers.js';
import {EDGE, NOZZLE, STEP} from './place.js';

const FAST = 1.65, WIDE = .3, TALL = .72, FILL = 8;       // FAST: how fast it comes out. WIDE, TALL: the swirl. FILL: how many beads fill the cone
export const nozzle = {x: 0, z: 0, out: 0, turn: 0, set: 0};        // where its end is now, and which three colours it pours
let flow = 0, shares = [1, 0, 0], held = -1, down = 0, gone = 0;
export const flowing = () => flow;

// moved: how far the belt has been moved, so that what is under the nozzle is at -moved along it. Returns the bead that is still in the nozzle
export function step(dt, moved) {
  const open = pouring(), most = Math.max(...open), total = open[0] + open[1] + open[2], before = flow; flow = most > .03 ? clamp(most * 1.15, .25, 1) : 0;
  if (gone !== cream.dropped) { held = held < 0 ? -1 : held - (cream.dropped - gone); gone = cream.dropped; }
  const along = -moved, slot = Math.round(along / STEP) * STEP, over = Math.abs(along - slot) < .3, {high, count} = pileAt(along, .42, EDGE - .15), up = Math.max(0, high - EDGE);
  const round = !over ? .1 : count < FILL ? .19 : up < TALL ? WIDE * Math.pow(1 - Math.pow(up / TALL, 1.5), .8) + .02 : .02; nozzle.out += (round - nozzle.out) * Math.min(1, dt * 7);
  if (flow) nozzle.turn += dt * flow * FAST / Math.max(nozzle.out, .1);
  nozzle.x = Math.cos(nozzle.turn) * nozzle.out; nozzle.z = Math.sin(nozzle.turn) * nozzle.out;
  if (!flow) { held = -1; return -1; }
  const t = before ? 1 - Math.exp(-dt * 14) : 1; shares = shares.map((was, i) => was + (open[i] / total - was) * t);
  if (!before) { held = add(along + nozzle.x, NOZZLE, nozzle.z, shares, true, nozzle.set); down = 0; }
  down += dt * FAST * flow; while (down >= LINK) { down -= LINK; held = add(along + nozzle.x, NOZZLE, nozzle.z, shares, false, nozzle.set); }
  cream.at[held * 3] = along + nozzle.x; cream.at[held * 3 + 1] = NOZZLE - down; cream.at[held * 3 + 2] = nozzle.z; return held;
}
