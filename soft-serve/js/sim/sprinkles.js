// The sprinkles. Each falls, sticks to the ice cream where it lands, and then floats on its surface wherever that goes. Those that miss lie on the belt or the desk, until ice cream flows over them.
import {around, cream} from './cream.js';
import {note} from './events.js';
import {outOf} from './place.js';

export const ALL = 600, COLOURS = 6;
export const sprinkles = [];                                // {at, speed, along, colour, on, bead, was}. along: which way it lies. on: '' in the air, 'cream', 'belt' or 'desk'
const SPREAD = .2, SKIN = .2, spot = [0, 0, 0], out = [0, 0, 0];       // SPREAD: how far the ice cream around a bead reaches. SKIN: how much of it there is at its surface
let next = 0;
export function sprinkle(at, speed) { const a = Math.random() * 6.283, b = Math.random() * 2 - 1, c = Math.sqrt(1 - b * b); sprinkles.push({at: [...at], speed: [...speed], along: [Math.cos(a) * c, b, Math.sin(a) * c], colour: next++ % COLOURS, on: '', bead: -1, was: [0, 0, 0]}); if (sprinkles.length > ALL) sprinkles.shift(); }

// How much ice cream there is at a place. Leaves the way out of it in out, and the nearest bead in nearest
let nearest = -1;
function depth([x, y, z]) {
  let sum = 0, best = 9; out[0] = out[1] = out[2] = 0; nearest = -1;
  around(x, y, z, SPREAD, (j, dx, dy, dz, d) => { const m = 1 - d * d / (SPREAD * SPREAD); sum += m * m * m; const k = 6 * m * m / (SPREAD * SPREAD); out[0] += dx * k; out[1] += dy * k; out[2] += dz * k; if (d < best) { best = d; nearest = j; } }); return sum;
}
function stick(one) { one.on = 'cream'; one.bead = nearest + cream.dropped; for (let k = 0; k < 3; k++) one.was[k] = cream.at[nearest * 3 + k]; }
// Brings one to the surface, and lays it flat against it
function float(one, most) {
  const much = depth(one.at); if (nearest < 0) return false; const steep = Math.hypot(...out) || 1e-3, go = Math.max(-most, Math.min(most, (much - SKIN) / Math.max(steep, 2))), deep = much > 1.4 ? most : 0;
  for (let k = 0; k < 3; k++) one.at[k] += out[k] / steep * go; one.at[1] += deep;        // one that is buried comes up
  const dot = (one.along[0] * out[0] + one.along[1] * out[1] + one.along[2] * out[2]) / steep; for (let k = 0; k < 3; k++) one.along[k] -= out[k] / steep * dot * .5; const long = Math.hypot(...one.along) || 1; for (let k = 0; k < 3; k++) one.along[k] /= long; return true;
}
let last = 0, turn = 0;
// flowing: the ice cream is moving or melting. Returns whether any are in the air
export function stepSprinkles(dt, shifted, flowing) {
  const slid = shifted - last; last = shifted; turn++; let falling = false, ticked = false;
  sprinkles.forEach((one, i) => {
    const {at, speed, along} = one; if (one.on === 'desk') at[0] -= slid;
    if (one.on === 'cream') {
      const j = one.bead - cream.dropped; if (j < 0 || j >= cream.n) { one.on = ''; speed.fill(0); } else if (flowing) {
        for (let k = 0; k < 3; k++) { at[k] += cream.at[j * 3 + k] - one.was[k]; one.was[k] = cream.at[j * 3 + k]; } if ((i + turn) % 3) return; if (float(one, .03)) stick(one); else { one.on = ''; speed.fill(0); }
      }
    } else if (one.on) { if (flowing && (i + turn) % 6 === 0 && depth(at) > SKIN) stick(one); }
    else {
      falling = true; speed[1] -= 9 * dt; const slow = Math.exp(-2.2 * dt); let hit = 0;
      for (let part = 0; part < 2; part++) {
        for (let k = 0; k < 3; k++) { if (!part) speed[k] *= slow; at[k] += speed[k] * dt / 2; } if (cream.n && depth(at) > SKIN) { stick(one); float(one, .08); hit = 9; break; }
        for (let k = 0; k < 3; k++) spot[k] = at[k]; hit = outOf(spot, .022, shifted); for (let k = 0; k < 3; k++) at[k] = spot[k]; if (hit === 1 || hit === 3) break; if (hit === 2) { speed[0] *= .5; speed[2] = Math.abs(speed[2]) * .5; }
      }
      if (hit === 1 || hit === 3) { if (speed[1] < -1.2) { speed[1] *= -.25; speed[0] += Math.random() * .6 - .3; speed[2] += Math.random() * .6 - .3; } else { one.on = hit === 3 ? 'desk' : 'belt'; along[1] = 0; const long = Math.hypot(...along) || 1; for (let k = 0; k < 3; k++) along[k] /= long; } }
      if (hit && hit !== 2 && !ticked) { ticked = true; note('tick', hit === 9 ? .25 : .5, 0); }
    }
  });
  return falling;
}
export function startSprinkles(shifted) { last = shifted; }
