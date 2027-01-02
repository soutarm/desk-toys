// Turns what the phone feels into pushes on the scene. What holds it up is left out, so tilting it slowly does nothing.
import {isApple, screenAngle} from '../device.js';
import {push} from '../sim/shake.js';

const SLOW = .22, DEAD = .16;                               // SLOW: seconds to get used to a new way of holding it. DEAD: what a hand does by itself, in g
let usual = null, last = 0;
export const forget = () => { usual = null; };
// x, y: from devicemotion, with gravity in it. time: milliseconds
export function felt(x, y, time) {
  const sign = (isApple ? -1 : 1) / 9.81, now = [x * sign, y * sign], dt = (time - last) / 1000; last = time; if (!usual || dt > .5) { usual = now; return; }
  const t = 1 - Math.exp(-dt / SLOW); usual = usual.map((v, i) => v + (now[i] - v) * t); const [a, b] = now.map((v, i) => v - usual[i]), size = Math.hypot(a, b); if (size < DEAD) return;
  const k = -(size - DEAD) / size, angle = screenAngle() * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle); push((a * c - b * s) * k, (a * s + b * c) * k);          // the phone goes one way, and what is in it stays behind
}
