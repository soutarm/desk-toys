// The spinner. Flick it round, or tap it for a push.
import {clamp} from '../config.js';
import {note} from './events.js';

export const REACH = .86;
export const spinner = {angle: .3, speed: 0};
const FASTEST = 42, DRAG = .16, RUB = .5;           // DRAG: share of the speed lost each second. RUB: what the bearing takes, whatever the speed
const ARM = 2 * Math.PI / 3;
const held = new Map();                             // for each finger, where it was last and how far it has gone
let arm = 0, since = 0, quiet = 0;

export function press(x, y, id = 0) { if (Math.hypot(x, y) > REACH) return false; held.set(id, {last: Math.atan2(y, x), moved: 0}); quiet = 0; return true; }
export function move(x, y, first, dt = 1 / 60, id = 0) {
  const finger = held.get(id); if (!finger || Math.hypot(x, y) < .08) return;
  const angle = Math.atan2(y, x); let d = angle - finger.last; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; finger.last = angle; finger.moved += Math.abs(d); quiet = 0;
  spinner.angle += d / held.size;                    // shared, if there are two of them
  spinner.speed += (clamp(d / Math.max(dt, .004), -FASTEST, FASTEST) - spinner.speed) * .45;
}
export function release(id = 0) { if (held.get(id)?.moved < .06) spinner.speed += spinner.speed < 0 ? -11 : 11; held.delete(id); }
export function step(dt) {
  const now = Math.floor(spinner.angle / ARM); since += dt;              // an arm has gone past. Only felt, not heard, and not so often that it blurs
  if (now !== arm) { arm = now; if (since > .06) { since = 0; note('arm', clamp(Math.abs(spinner.speed) / 20, .2, 1), 0); } }
  if (held.size) { quiet += dt; if (quiet > .05) spinner.speed *= Math.exp(-dt * 14); return true; }
  spinner.angle += spinner.speed * dt; spinner.speed = clamp(spinner.speed, -FASTEST, FASTEST) * Math.exp(-DRAG * dt);
  spinner.speed -= Math.sign(spinner.speed) * Math.min(Math.abs(spinner.speed), RUB * dt);
  return spinner.speed !== 0;
}
