// What the machine is made of, and where. Every part is a shape, a place and a look.
import {ball, box, knob, lathe, ring} from './meshes.js';
import {belt} from '../sim/belt.js';
import {PLACES, levers} from '../sim/levers.js';
import {BELT, EDGE, NOZZLE, STEP, TOP, room} from '../sim/place.js';
import {nozzle} from '../sim/pour.js';
import {TOPPINGS, drawToppings} from './toppings.js';

const HEAD = NOZZLE + .68, FRONT = .56, ARM = .5, UP = .62, DOWN = -.62, CONE = .86;      // UP and DOWN: how steeply a lever points, in radians
export const SHAPES = {
  base: () => box(1.16, .07, .98, .065), head: () => box(1.02, .44, .84, .2), cap: () => box(.8, .07, .62, .065), stripe: () => box(1.03, .045, .85, .04),
  nozzle: () => lathe([[.03, .03], [.1, 0], [.125, .03], [.15, .12], [.23, .24], [.23, .3]], 60, 5, .05), collar: () => ring(.17, .25, .06), plate: () => knob(.5, .015, .005),
  strip: () => box(40, .1, BELT - .04, .05), rail: () => box(40, .065, .035, .03), rib: () => box(.02, .012, BELT - .1, .01),
  slot: () => box(.085, .25, .03, .028), arm: () => box(.042, .042, ARM / 2, .04), pivot: () => ball(.085), grip: () => ball(.155),
  stand: () => knob(.38, .1, .035), cup: () => lathe([[.27, .08], [.25, .32], [.235, .34], [.205, .34], [.19, .31], [.2, .08]], 48), cone: () => lathe([[.03, 0], [.05, .0], [.285, .74], [.33, .75], [.345, .78], [.345, CONE - .015], [.325, CONE], [.29, CONE - .01], [.265, CONE - .08], [.2, CONE - .3], [0, CONE - .32]], 56),
  ...TOPPINGS
};
const FLAT = [1, 0, 0, 0, 1, 0, 0, 0, 1], STANDING = [1, 0, 0, 0, 0, -1, 0, 1, 0];      // columns. The round shapes are made lying on their backs, so they are stood up.
const pointing = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; };    // its length along the way it points
const angleOf = lever => UP + (DOWN - UP) * lever.at;
export function gripAt(i, at = levers[i].at) { const a = angleOf({at}); return [PLACES[i], HEAD + .02 + Math.sin(a) * (ARM + .07), FRONT + Math.cos(a) * (ARM + .07)]; }      // the middle of the knob, for drawing and for touch

// add(shape, place, look, own turn)
export function drawParts(add, look) {
  const wide = [room.wide, 0, 0, 0, 1, 0, 0, 0, 1]; add('base', [0, .07, -.12], look.trim, wide); add('head', [0, HEAD, -.3], look.body, wide); add('stripe', [0, HEAD - .3, -.3], look.trim, wide); add('cap', [0, HEAD + .47, -.35], look.trim, wide);
  add('plate', [0, NOZZLE + .25, 0], look.dark, [1, 0, 0, 0, 0, 1, 0, -1, 0]); add('collar', [nozzle.x, NOZZLE + .27, nozzle.z], look.trim, [1, 0, 0, 0, 0, 1, 0, -1, 0]); add('nozzle', [nozzle.x, NOZZLE, nozzle.z], look.steel, STANDING);
  PLACES.forEach((x, i) => { const a = angleOf(levers[i]), c = Math.cos(a), s = Math.sin(a), y = HEAD + .02; add('slot', [x, y, FRONT - .01], look.dark); add('pivot', [x, y, FRONT], look.trim); add('arm', [x, y + s * ARM / 2, FRONT + c * ARM / 2], look.steel, pointing(a)); add('grip', gripAt(i), look.knobs[i]); });
  add('strip', [0, TOP - .1, 0], look.belt); for (const z of [-BELT, BELT]) add('rail', [0, TOP - .07, z], look.trim);
  const gap = .42, first = ((belt.at % gap) + gap) % gap; for (let k = -11; k <= 10; k++) add('rib', [k * gap + first, TOP, 0], look.dark);
}
// The cones in sight, each on its stand. far: how far to the side can be seen
export function drawCones(add, look, far) { const first = Math.ceil((-belt.at - far) / STEP), last = Math.floor((-belt.at + far) / STEP); for (let k = first; k <= last; k++) { const x = k * STEP + belt.at; add('stand', [x, TOP, 0], look.trim, STANDING); add('cup', [x, TOP, 0], look.trim, STANDING); add('cone', [x, EDGE - CONE, 0], look.cone, STANDING); } }
export {FLAT, drawToppings};
