// The cherries: soft balls with a stem. Dropped on ice cream they sink in a little and stick. As it melts they go with it, slide down the steeper side and roll off.
// Places are along the belt, as for the ice cream. Once on the desk they stay there when the belt moves.
import {around, cream, shove, solids} from './cream.js';
import {note} from './events.js';
import {EDGE, STEP, outOf} from './place.js';

export const ROUND = .145, MANY = 14;                       // how big one is, and how many there can be outside the bowl. After that the oldest goes
const SUNK = .02, UPRIGHT = [1, 0, 0, 0, 0, -1, 0, 1, 0], SLICE = 1 / 120;       // SUNK: how deep a bead of ice cream gives way
export const cherries = [];                                 // {at, speed, turn, to, on, rest}. turn: three columns. to: where a finger wants it, or null. on: '' in the air, 'cream', 'belt' or 'desk'. rest: nothing happens to it now. free: seconds in which it has been shaken off the ice cream

export function newCherry(at, to = null) { const cherry = {at: [...at], speed: [0, 0, 0], turn: [...UPRIGHT], to, on: '', rest: false, calm: 0, tired: 0, soft: 0, free: 0, bead: -1, was: [0, 0, 0], r: ROUND + .05}; cherries.push(cherry); if (cherries.length > MANY) cherries.splice(cherries.findIndex(c => !c.to), 1); share(); return cherry; }
export function drop(cherry) { const k = cherries.indexOf(cherry); if (k >= 0) cherries.splice(k, 1); share(); }
export function share() { solids.length = 0; solids.push(...cherries); }          // the ice cream goes round them
// Sets one going, and with it whatever lies on top of it
export function wake(cherry) { cherry.rest = false; cherry.calm = cherry.tired = 0; for (const other of cherries) if (other.rest && other.at[1] > cherry.at[1] + .02 && Math.hypot(...other.at.map((v, k) => v - cherry.at[k])) < ROUND * 2 + .03) wake(other); }
// Turns it by an angle about an axis lying flat, as it rolls
function roll(cherry, x, z) {
  const far = Math.hypot(x, z), a = far / ROUND; if (a < 1e-5) return; const ux = z / far, uz = -x / far, c = Math.cos(a), s = Math.sin(a), t = cherry.turn;
  for (let k = 0; k < 9; k += 3) { const [p, q, r] = [t[k], t[k + 1], t[k + 2]], dot = (ux * p + uz * r) * (1 - c); t[k] = p * c - uz * q * s + ux * dot; t[k + 1] = q * c + (uz * p - ux * r) * s; t[k + 2] = r * c + ux * q * s + uz * dot; }
}
const spot = [0, 0, 0], way = [0, 0, 0];
// Brings it out of the ice cream. Returns how many beads it touches, and leaves the way out of them in way
function outOfCream(cherry) {
  const {at} = cherry; let count = 0; way[0] = way[1] = way[2] = 0; const far = ROUND + .115;
  for (let pass = 0; pass < 2; pass++) around(at[0], at[1], at[2], far, (_, dx, dy, dz, d) => {
    if (!pass) { count++; way[0] += dx / d; way[1] += dy / d; way[2] += dz / d; } const over = far - SUNK - d; if (over > 0) { const k = over * .3 / d; at[0] += dx * k; at[1] += dy * k; at[2] += dz * k; }
  });
  const long = Math.hypot(...way) || 1; way[0] /= long; way[1] /= long; way[2] /= long; return count;
}
// Two cherries that touch move apart, and lose the speed at which they met. One that lies still is only set going by a real knock.
function bump(cherry, other) {
  const {at, speed} = cherry;
  const d3 = at.map((v, k) => v - other.at[k]), d = Math.hypot(...d3) || .01, over = ROUND * 2 - d; if (over <= 0) return;
  if (!cherry.on && other.on && d3[1] > d * .3) cherry.on = other.on === 'desk' ? 'desk' : 'belt';          // it lies on the other
  const n = d3.map(v => v / d), meet = n.reduce((sum, v, k) => sum + v * (speed[k] - other.speed[k]), 0); if (other.rest && (meet < -.3 || over > .03)) wake(other); const share = other.rest || other.to ? 1 : .5;
  for (let k = 0; k < 3; k++) { at[k] += n[k] * over * share; if (share < 1) other.at[k] -= n[k] * over * share; if (meet < 0) { speed[k] -= n[k] * meet * share; if (share < 1) other.speed[k] += n[k] * meet * share; } }
}
function slice(cherry, h, shifted, flowing) {
  const {at, speed, to} = cherry, [x, y, z] = at;
  if (to) { for (let k = 0; k < 3; k++) { speed[k] = (to[k] - at[k]) * 22; at[k] += speed[k] * h; } cherry.on = ''; cherry.bead = -1; return; }
  if (cherry.on === 'cream') {                              // goes with the bead it lies on, and very slowly down
    const i = cherry.bead - cream.dropped, a = i * 3; if (cherry.bead >= 0 && i >= 0 && i < cream.n) { const move = [0, 1, 2].map(k => cream.at[a + k] - cherry.was[k]); if (Math.hypot(...move) < .3) for (let k = 0; k < 3; k++) at[k] += move[k] * .8; }
    at[1] -= (way[1] < .35 ? .4 : .015) * h * (flowing || cherry.soft > 0 ? 1 : 0); cherry.soft -= h;
  } else { speed[0] += shove[0] * h; speed[1] -= 9 * h; for (let k = 0; k < 3; k++) { speed[k] *= Math.exp(-.9 * h); speed[k] = Math.max(-4, Math.min(4, speed[k])); at[k] += speed[k] * h; } }
  cherry.free -= h; const beads = cream.n && !(cherry.free > 0) ? outOfCream(cherry) : 0;
  let clings = false; if (beads < 2 && cherry.on === 'cream' && !(cherry.free > 0)) around(at[0], at[1], at[2], ROUND + .155, () => { clings = true; });          // it is sticky, so it does not let go at once
  if (beads > 1 || clings) {
    if (cherry.on !== 'cream') { if (speed[1] < -.4) note('plop', .8, 0); cherry.soft = .5; } cherry.on = 'cream'; speed[0] = speed[1] = speed[2] = 0;
    let best = Infinity; around(at[0], at[1], at[2], .34, (j, dx, dy, dz, d) => { if (d < best) { best = d; cherry.bead = j + cream.dropped; for (let k = 0; k < 3; k++) cherry.was[k] = cream.at[j * 3 + k]; } });
    if (beads > 1 && way[1] < -.1) { cherry.on = ''; cherry.bead = -1; }          // it hangs under it, and lets go
  } else if (cherry.on === 'cream') { cherry.on = ''; cherry.bead = -1; }
  for (let k = 0; k < 3; k++) spot[k] = at[k]; const hit = outOf(spot, ROUND / .7, shifted), fell = speed[1]; for (let k = 0; k < 3; k++) at[k] = spot[k];
  if (hit === 1 || hit === 3) {
    if (fell < -.5) { note('knock', Math.min(1, -fell / 3), 0); speed[1] = -fell * .28; } else speed[1] = Math.max(0, speed[1]);
    if (hit === 1 && cherry.on !== 'cream') downhill(cherry, h);
    if (cherry.on !== 'cream') { cherry.on = hit === 3 ? 'desk' : 'belt'; const grip = Math.exp(-2.2 * h); speed[0] *= grip; speed[2] *= grip; }
  } else if (hit === 2 && cherry.on !== 'cream') { speed[0] += (at[0] - x) * 6; speed[2] += (at[2] - z) * 6; }
  for (const other of cherries) if (other !== cherry) bump(cherry, other);
}
// Nothing balances on the edge of a cone, or on its stand. Inside the edge it rolls to the middle, and from anywhere else to the outside.
const ROOM = .1;                                            // how far from the middle it can lie inside a cone
function downhill({at, speed}, h) {
  const x = at[0] - Math.round(at[0] / STEP) * STEP, z = at[2], out = Math.hypot(x, z), top = at[1] > EDGE - .15; if (out > (top ? .5 : .56) || at[1] < .48) return;
  if (top && out < .29) { const slow = Math.exp(-7 * h); speed[0] *= slow; speed[2] *= slow; } if (top && out < ROOM) return;
  const way = top && out < .29 ? -1 : 1, k = way * 5 * h / (out || 1e-3); speed[0] += (out < 1e-3 ? 1 : x) * k; speed[2] += (out < 1e-3 ? .3 : z + .02) * k;
}
let last = 0, spare = 0;
// flowing: the ice cream is moving or melting. Returns whether anything moves
export function stepCherries(dt, shifted, flowing) {
  const slid = shifted - last; last = shifted; if (slid) for (const cherry of cherries) if (cherry.on === 'desk') cherry.at[0] -= slid;
  // what lies on ice cream goes with it, and what lies elsewhere may be reached by it
  if (flowing) for (const cherry of cherries) { if (!cherry.rest) continue; let near = cherry.on === 'cream' ? 2 : 0; if (!near) around(...cherry.at, ROUND + .1, () => near++); if (near > 1) wake(cherry); }
  if (cherries.every(c => c.rest)) return false; spare = Math.min(spare + dt, .05); const from = cherries.map(({at}) => [...at]), time = Math.floor(spare / SLICE) * SLICE;
  for (; spare >= SLICE; spare -= SLICE) for (const cherry of cherries) if (!cherry.rest) slice(cherry, SLICE, shifted, flowing);
  // it turns by as far as it has really gone, so that two that push at each other do not spin on the spot
  if (time > 0) cherries.forEach((cherry, k) => {
    if (cherry.rest || cherry.to) return; const [x, y, z] = cherry.at.map((v, c) => v - from[k][c]), fast = Math.hypot(x, y, z) / time; if (cherry.on && Math.hypot(x, z) / time > .012) roll(cherry, x, z);
    cherry.tired = cherry.on ? cherry.tired + time : 0; cherry.calm = fast < .05 + Math.max(0, cherry.tired - 1.5) ** 2 * .06 ? cherry.calm + time : 0;       // the longer it fidgets, the sooner it gives up
    if (cherry.calm > .3 && cherry.on && !(cherry.soft > 0)) { cherry.rest = true; cherry.speed.fill(0); }
  });
  return true;
}
export function startAt(shifted) { last = shifted; for (const cherry of cherries) wake(cherry); share(); }
