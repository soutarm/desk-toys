// The swinging balls. Each hangs from its own string and is only an angle and a speed. Balls touch when their angles match,
// because the strings are all the same length and hang one ball apart, and equal balls that meet swap speeds.
// The size of the cradle on the screen makes no difference here.
import {clamp} from '../config.js';

export const MOST = 7;                      // balls
export const habits = {swing: .42};         // how far the unseen hand lifts a ball, in radians. Longer strings need less.
const FURTHEST = 1.1;                       // how far any ball can be pulled
const PERIOD = 1.5;                         // seconds there and back
const BOUNCE = .988, DRAG = .035;           // what a real one loses at each knock, and to the air each second
const SLICE = 1 / 960;                      // small, so that knocks happen one after another as they do in steel
const REST = .0004;                         // below this much movement the cradle counts as still

export const balls = [];                    // from left to right. angle: 0 hangs straight down. pull: where a finger holds it, or null
export const knocks = [];                   // since last asked for. hard: 0 to about 1. at: 0 left to 1 right. ago: seconds
export const takeKnocks = () => knocks.splice(0);

let aim = 0, still = 0, hand = null, lifts = 0;       // aim: how much movement auto keeps up

export function setCount(count) {
  while (balls.length > count) balls.pop();
  while (balls.length < count) balls.push({angle: 0, speed: 0, pull: null});
  for (const ball of balls) Object.assign(ball, {angle: 0, speed: 0, pull: null});
  aim = 0; still = 9; hand = null; lifts = 0;
}
const quick = pace => 2 * Math.PI / PERIOD * pace;    // the natural frequency
export function movement(lean = 0) {                  // height and speed together: this only changes when something is lost or added
  let sum = 0; for (const {angle, speed} of balls) sum += .5 * speed * speed / quick(1) ** 2 + 1 - Math.cos(angle - lean);
  return sum;
}
export const isStill = lean => !hand && balls.every(ball => ball.pull === null) && movement(lean) < 1e-7;

// Holding a ball, and letting it go. The balls beyond it are pushed along.
export function hold(i, angle) { if (hand) { balls[lifted()].pull = null; hand = null; } balls[i].pull = clamp(angle, -FURTHEST, FURTHEST); }
export function letGo(i) { if (balls[i]) balls[i].pull = null; aim = 0; still = 0; }
export const holding = () => !hand && held();                  // a person has a ball, not the unseen hand
export const held = () => balls.some(ball => ball.pull !== null);

// The unseen hand that starts a still cradle: one ball the first time, sometimes two after that. ready: the ball is already up.
export function lift(ready) {
  const many = lifts++ && Math.random() < .35 && balls.length > 3 ? 2 : 1, left = lifts % 2 === 1;
  hand = {left, many, time: 0};
  if (ready) { hand.time = 1.6; for (let k = 0; k < many; k++) balls[left ? k : balls.length - 1 - k].angle = habits.swing * (left ? -1 : 1); }
}
const lifted = () => hand.left ? hand.many - 1 : balls.length - hand.many;       // the ball the unseen hand has hold of
function moveHand(dt) {
  hand.time += dt;
  const t = clamp(hand.time / 1.6, 0, 1), out = habits.swing * t * t * (3 - 2 * t) * (hand.left ? -1 : 1);
  const i = lifted();
  if (hand.time > 2.1) { hand = null; letGo(i); } else balls[i].pull = out;
}

// lean: the angle that counts as straight down, when the phone is tilted. pace: how fast time runs. keep: auto, which loses nothing
export function step(dt, lean, pace, keep) {
  if (hand) moveHand(dt);
  const n = balls.length, count = Math.max(1, Math.round(dt / SLICE)), t = dt / count, w = quick(1), slow = Math.exp(-(keep ? 0 : DRAG) * t * pace), bounce = keep ? 1 : BOUNCE;
  // Balls pushed along by a finger lean on it quietly instead of flying off
  const first = balls.findIndex(ball => ball.pull !== null && ball.pull < lean), last = balls.findLastIndex(ball => ball.pull !== null && ball.pull > lean), calm = Math.exp(-14 * t);
  balls.forEach((ball, i) => { ball.leans = ball.pull === null && (i < first || last >= 0 && i > last); });
  let heard = null;                                   // a knock runs along the whole row at once, so there is one to hear
  for (let k = 0; k < count; k++) {
    for (const ball of balls) {
      if (ball.pull !== null) ball.speed = clamp((ball.pull - ball.angle) * 22, -6, 6);
      else ball.speed = (ball.speed - w * w * Math.sin(ball.angle - lean) * t * pace) * slow;
      if (ball.leans) ball.speed *= calm;
      ball.angle += ball.speed * t * (ball.pull !== null ? 1 : pace);
      if (Math.abs(ball.angle) > FURTHEST + .1) { ball.angle = clamp(ball.angle, -FURTHEST - .1, FURTHEST + .1); ball.speed *= -.3; }       // the string goes slack
    }
    let hard = 0, at = 0;
    for (let pass = 0; pass < n; pass++) {
      let any = false;
      for (let i = 0; i < n - 1; i++) {
        const a = balls[i], b = balls[i + 1], meet = a.speed - b.speed;
        if (a.angle < b.angle || meet <= 1e-9) continue;
        any = true; if (meet > hard) { hard = meet; at = (i + .5) / (n - 1); }
        const fingers = (a.pull !== null ? 1 : 0) - (b.pull !== null ? 1 : 0);
        if (fingers > 0) b.speed = a.speed; else if (fingers < 0) a.speed = b.speed;      // a held ball does not give way
        else { const give = meet * (1 + (meet < .02 ? 0 : bounce)) / 2; a.speed -= give; b.speed += give; }
      }
      if (!any) break;
    }
    for (let i = 0; i < n - 1; i++) {                 // balls cannot stay inside each other
      const a = balls[i], b = balls[i + 1], over = a.angle - b.angle; if (over <= 0) continue;
      if (a.pull !== null) b.angle = a.angle; else if (b.pull !== null) a.angle = b.angle; else { a.angle -= over / 2; b.angle += over / 2; }
    }
    if (hard > .02 && !(heard && heard.hard >= hard / w / .6)) heard = {hard: hard / w / .6, at, ago: (count - 1 - k) * t};
  }
  if (heard && knocks.length < 12) knocks.push(heard);
  if (held()) { aim = 0; still = 0; return; }
  const now = movement(lean);
  if (keep) {                                         // hold on to the size of the swing it was let go with
    if (!aim && now > .002) aim = now;
    if (aim && now > REST) { const top = 1 + clamp((aim - now) / aim, -1, 1) * dt * .8; for (const ball of balls) ball.speed *= top; }
    still = now < .002 ? still + dt : 0; if (still > 2.5) { still = 0; lift(); }
  } else aim = 0;
  if (now < 1e-6) for (const ball of balls) { ball.speed *= .9; ball.angle += (lean - ball.angle) * .1; }          // comes fully to rest
}
