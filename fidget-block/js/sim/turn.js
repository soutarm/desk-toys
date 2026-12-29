// A dial with magnetic notches, and a ball in the middle that rolls any way and clicks when it is pressed
import {clamp} from '../config.js';
import {cling, spring} from './ease.js';
import {note} from './events.js';
import {LEVEL, rolled} from './rolling.js';

export const NOTCHES = 20, REACH = .74, NOTCH = 2 * Math.PI / NOTCHES;
export const dial = {at: 0};                         // radians
export const HIGH = .32;                              // how far the top stands out, for working out where a finger is
export const ball = {r: .27, turn: LEVEL, vx: 0, vy: 0, at: 0};       // at: 0 up to 1 pressed in
const SOON = .08, SLIP = .035, FASTEST = 7, TICK = .4;                // SOON: seconds. A finger that has not moved SLIP by then is pressing, not rolling. TICK: radians between the little ticks of rolling
let thumb = null, tapped = 0, rolledBy = 0, since = 0;                // thumb: {x, y, time, still, down, rolling}

function rollBall(dx, dy) {
  ball.turn = rolled(ball.turn, dx, dy, ball.r); rolledBy += Math.hypot(dx, dy) / ball.r;
  if (rolledBy > TICK) { rolledBy %= TICK; if (since > .045) { since = 0; note('roll', clamp(Math.hypot(ball.vx, ball.vy) / 3, .4, 1), 0); } }
}
function stepBall(dt) {
  since += dt; tapped = Math.max(0, tapped - dt);
  if (thumb) {
    thumb.time += dt; thumb.still += dt; if (thumb.still > .06) ball.vx = ball.vy = 0;
    if (!thumb.rolling && !thumb.down && thumb.time > SOON) { thumb.down = true; note('down', 1, 0); }
  } else if (ball.vx || ball.vy) {
    rollBall(ball.vx * dt, ball.vy * dt); const slow = Math.exp(-1.6 * dt); ball.vx *= slow; ball.vy *= slow; if (Math.hypot(ball.vx, ball.vy) < .02) ball.vx = ball.vy = 0;
  }
  return spring(ball, thumb?.down || tapped ? 1 : 0, dt, 2600, 70) || !!thumb || tapped > 0 || ball.vx !== 0 || ball.vy !== 0;
}

let held = false, last = 0, finger = 0, notch = 0;

export function press(x, y) {
  if (Math.hypot(x, y) < ball.r + .04) { thumb = {x, y, time: 0, still: 0, down: false, rolling: false}; ball.vx = ball.vy = 0; return true; }
  if (Math.hypot(x, y) > REACH + .08) return false; held = true; last = Math.atan2(y, x); finger = notch * NOTCH; return true;
}
export function move(x, y, first, dt = 1 / 60) {
  if (thumb) {
    const dx = x - thumb.x, dy = y - thumb.y; if (!thumb.rolling && Math.hypot(dx, dy) < (thumb.down ? SLIP * 2 : SLIP)) return;
    if (thumb.down) { thumb.down = false; note('up', .8, 0); }                   // pressed, then rolled: it comes back up first
    thumb.rolling = true; thumb.x = x; thumb.y = y; thumb.still = 0; const t = Math.max(dt, .004);
    ball.vx += (clamp(dx / t, -FASTEST, FASTEST) - ball.vx) * .5; ball.vy += (clamp(dy / t, -FASTEST, FASTEST) - ball.vy) * .5; rollBall(dx, dy); return;
  }
  if (!held || Math.hypot(x, y) < .1) return;
  const angle = Math.atan2(y, x); let d = angle - last; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; last = angle; finger += d;
}
export function release() {
  if (thumb && !thumb.rolling) { if (thumb.down) note('up', .8, 0); else { tapped = .07; note('down', 1, 0); } }        // a quick tap still goes all the way in
  thumb = null; held = false;
}
export function step(dt) {
  const rolling = stepBall(dt), to = held ? cling(finger, NOTCH, .93) : notch * NOTCH, near = Math.round((held ? finger : to) / NOTCH);
  if (near !== notch) { notch = near; note('notch', .8, 0); }
  return spring(dial, to, dt, 3200, 72) || held || rolling;
}
