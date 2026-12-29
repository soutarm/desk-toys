// Which way is down. Tilt gives it from the sensors; otherwise the tank rocks slowly by itself, like the motor in the real toy.
import {GRAVITY, clamp} from '../config.js';
import {settings, state} from '../state.js';
import {W, H} from './fluid.js';

const BEAT = 1.04;
let clock = 0, sway = 0, sweep = .2, nudge = 0;             // sway: fades rocking in and out, sweep: how far it leans
let restX = 0, restY = -1, still = 0;

// Slow and even in every window shape. The widest lean keeps the whole floor of the tank covered: a wide tank runs dry
// at one end sooner, and rocking near the liquid's own rhythm piles it up further, so both rein it in.
export function rockLimit() {
  const depth = clamp(settings.fill, .35, .5) * H, k = Math.PI / W, own = Math.sqrt(GRAVITY * k * Math.tanh(k * depth)), w = BEAT * settings.pace / own;
  return Math.min(.38, Math.atan(2 * depth / W) * .52 * Math.max(.3, 1 - w * w));
}
export const restartRocking = () => { clock = 0; };

// push: -1 to 1 from the arrow keys. Returns the pull on the liquid in g, in screen directions.
export function rock(dt, push) {
  nudge += (push * .9 - nudge) * Math.min(1, dt * 6);
  clock += dt * settings.pace; sway += ((state.rocking ? 1 : 0) - sway) * Math.min(1, dt * 1.5);
  sweep += (rockLimit() * settings.depth - sweep) * Math.min(1, dt * 2);
  const angle = Math.sin(clock * BEAT) * sweep * sway + nudge;
  return [Math.sin(angle), -Math.cos(angle)];
}

// Held steady? Then let the swell die down instead of ringing on, most of all in a wide tank.
export function settle(dt, x, y) {
  const moved = Math.hypot(x - restX, y - restY), f = Math.min(1, dt * 5); restX += (x - restX) * f; restY += (y - restY) * f;
  still = moved < .07 && !state.fingers.length ? still + dt : 0;
  state.calm += ((still > .5 ? (W > H ? 1.8 : 1) : 0) - state.calm) * Math.min(1, dt * (still ? 1.5 : 10));
}
