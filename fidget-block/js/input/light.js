// Moves the light as the phone moves. The light stays where it is in the room, so in the phone's own directions it swings the other way.
// It then drifts back to where it was set, so that settling into a new position never leaves it stuck.
// Turns are kept as [x, y, z, w]. Directions are the screen's: x right, y up, z out towards you.
import {screenAngle} from '../device.js';

const MORE = 1.5;                 // the light moves this much further than the phone, so that a small tilt shows
const FURTHEST = 1.05;            // radians from where it was set
const HOME = 25, SMOOTH = .07;    // seconds to drift back, and to follow
const STILL = [0, 0, 0, 1], RADIANS = Math.PI / 180;

let phone = null, pulled = null, heard = -1e9, felt = -1e9, wanted = STILL, now = STILL, side = 0;

const join = ([a, b, c, d], [x, y, z, w]) => [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z];
const back = ([x, y, z, w]) => [-x, -y, -z, w];
const unit = q => { const d = Math.hypot(...q) * (q[3] < 0 ? -1 : 1) || 1; return q.map(v => v / d); };
const angleOf = q => 2 * Math.atan2(Math.hypot(q[0], q[1], q[2]), q[3]);
function scaled(q, by, most = Math.PI) {               // the same turn, but further or less far
  const long = Math.hypot(q[0], q[1], q[2]); if (long < 1e-9) return STILL;
  const half = Math.min(angleOf(q) * by, most) / 2, s = Math.sin(half) / long; return [q[0] * s, q[1] * s, q[2] * s, Math.cos(half)];
}
function swing(turn) {                                 // turn: from the phone's directions a moment ago to its directions now
  const a = screenAngle(); if (a !== side) { side = a; wanted = now = STILL; return; }          // the picture has turned round: start again
  const c = Math.cos(a * RADIANS), s = Math.sin(a * RADIANS), [x, y, z, w] = unit(turn);
  wanted = scaled(unit(join(scaled([x * c - y * s, x * s + y * c, z, w], MORE), wanted)), 1, FURTHEST);
}

// From deviceorientation, in degrees. time: milliseconds
export function turned(alpha, beta, gamma, time) {
  const [a, b, g] = [alpha || 0, beta, gamma].map(v => v * RADIANS / 2);
  const next = join(join([0, 0, Math.sin(a), Math.cos(a)], [Math.sin(b), 0, 0, Math.cos(b)]), [0, Math.sin(g), 0, Math.cos(g)]);
  if (phone && time - heard < 500) swing(join(back(next), phone));
  phone = next; heard = time;
}
// Where only the pull of gravity is known. Turning flat on a table can't be felt this way, but tilting can.
export function leaned(x, y, z, time) {
  if (time - heard < 1000) { pulled = null; return; }
  const d = Math.hypot(x, y, z), late = time - felt > 500; felt = time; if (d < .3) return;
  if (!pulled || late) { pulled = [x / d, y / d, z / d]; return; }
  const old = pulled, mixed = old.map((v, i) => v + ([x, y, z][i] / d - v) * .12), m = Math.hypot(...mixed); pulled = mixed.map(v => v / m);
  const [a, b, c] = old, [e, f, g] = pulled; swing([b * g - c * f, c * e - a * g, a * f - b * e, 1 + a * e + b * f + c * g]);
}
export function follow(dt, on) {                       // once a frame
  wanted = on ? scaled(wanted, Math.exp(-dt / HOME)) : STILL; const t = 1 - Math.exp(-dt / SMOOTH), way = wanted[3] * now[3] + wanted[0] * now[0] + wanted[1] * now[1] + wanted[2] * now[2] < 0 ? -1 : 1;
  now = unit(now.map((v, i) => v + (wanted[i] * way - v) * t));
}
export function lightFrom([x, y, z]) {                 // where a light set in this direction is now
  const [a, b, c, w] = now, p = 2 * (b * z - c * y), q = 2 * (c * x - a * z), r = 2 * (a * y - b * x);
  return [x + w * p + b * r - c * q, y + w * q + c * p - a * r, z + w * r + a * q - b * p];
}
