// The spinner. Flick it round, or tap it for a push.
import {clamp} from '../config.js';
import {note} from './events.js';

export const REACH = .86;
export const spinner = {angle: .3, speed: 0};
const FASTEST = 42, DRAG = .16, RUB = .5;           // DRAG: share of the speed lost each second. RUB: what the bearing takes, whatever the speed
const ARM = 2 * Math.PI / 3;
let arm = 0, since = 0, held = false, last = 0, moved = 0, quiet = 0;
const turnTo = angle => { let d = angle - last; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; last = angle; return d; };

export function press(x, y) { if (Math.hypot(x, y) > REACH) return false; held = true; last = Math.atan2(y, x); moved = 0; quiet = 0; return true; }
export function move(x, y, first, dt = 1 / 60) {
  if (!held || Math.hypot(x, y) < .08) return;
  const d = turnTo(Math.atan2(y, x)); spinner.angle += d; moved += Math.abs(d); quiet = 0;
  spinner.speed += (clamp(d / Math.max(dt, .004), -FASTEST, FASTEST) - spinner.speed) * .45;
}
export function release() { if (held && moved < .06) spinner.speed += spinner.speed < 0 ? -11 : 11; held = false; }
export function step(dt) {
  const now = Math.floor(spinner.angle / ARM); since += dt;              // an arm has gone past. Only felt, not heard, and not so often that it blurs
  if (now !== arm) { arm = now; if (since > .06) { since = 0; note('arm', clamp(Math.abs(spinner.speed) / 20, .2, 1), 0); } }
  if (held) { quiet += dt; if (quiet > .05) spinner.speed *= Math.exp(-dt * 14); return true; }
  spinner.angle += spinner.speed * dt; spinner.speed = clamp(spinner.speed, -FASTEST, FASTEST) * Math.exp(-DRAG * dt);
  spinner.speed -= Math.sign(spinner.speed) * Math.min(Math.abs(spinner.speed), RUB * dt);
  return spinner.speed !== 0;
}
