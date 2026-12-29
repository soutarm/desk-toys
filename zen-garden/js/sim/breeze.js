// Smooths the whole garden gently: grooves soften and fill along a front that crosses the sand
import {W, H, K, nx, ny, height, stone, bed, touched} from './sand.js';

const CROSSING = 5, SOFT = 26;         // seconds to cross, and how wide the front is in units
export const breeze = {at: -1, shaken: 0};         // at: how far across, 0 to 1. Below 0: still air. shaken: seconds left of the whole garden falling flat
const FALL = .7;

export const startBreeze = () => { breeze.at = 0; };
export const stopBreeze = () => { breeze.at = -1; breeze.shaken = 0; };
export const shakeFlat = () => { breeze.at = -1; breeze.shaken = FALL; };

function fall(dt) {                       // every groove slumps at once
  breeze.shaken = Math.max(0, breeze.shaken - dt); const last = !breeze.shaken, rate = last ? 1 : 1 - Math.exp(-dt * 7), sand = height, rock = stone, level = bed, count = nx * ny;
  for (let n = 0; n < count; n++) if (!(rock[n] > 0)) sand[n] += (level[n] - sand[n]) * rate;
  touched(0, 0, nx - 1, ny - 1); return true;
}

export function blow(dt) {
  if (breeze.shaken > 0) return fall(dt);
  if (breeze.at < 0) return false;
  breeze.at += dt / CROSSING;
  const down = H > W, long = down ? H : W, front = breeze.at * (long + SOFT + 14) - 7;
  const a = Math.max(0, Math.floor((front - SOFT - 8) * K)), b = Math.min(down ? ny : nx, Math.ceil((front + 8) * K));
  const rate = 1 - Math.exp(-dt * 9 * (long + SOFT) / (SOFT * CROSSING));
  if (b > a) {
    const x0 = down ? 0 : a, x1 = down ? nx : b, y0 = down ? a : 0, y1 = down ? b : ny;
    const sand = height, rock = stone, level = bed, wide = nx, edge = Float32Array.from({length: down ? nx : ny}, (_, i) => front + 4.5 * Math.sin((i + .5) / K * .09) + 2 * Math.sin((i + .5) / K * .31 + 2));       // where it has got to is not quite a straight line
    for (let j = y0; j < y1; j++) for (let i = x0, n = x0 + j * wide; i < x1; i++, n++) {
      const behind = down ? edge[i] - (j + .5) / K : edge[j] - (i + .5) / K;
      if (behind > 0 && !(rock[n] > 0)) sand[n] += (level[n] - sand[n]) * rate * (behind < 14 ? behind / 14 : 1);
    }
    touched(x0, y0, x1 - 1, y1 - 1);
  }
  if (breeze.at >= 1) breeze.at = -1;
  return true;
}
