// Smooths the whole garden gently: grooves soften and fill along a front that crosses the sand
import {clamp} from '../config.js';
import {W, H, K, nx, ny, height, stone, levelAt, touched} from './sand.js';

const CROSSING = 5, SOFT = 26;         // seconds to cross, and how wide the front is in units
export const breeze = {at: -1};         // how far across, 0 to 1. Below 0: still air.

export const startBreeze = () => { breeze.at = 0; };
export const stopBreeze = () => { breeze.at = -1; };

export function blow(dt) {
  if (breeze.at < 0) return false;
  breeze.at += dt / CROSSING;
  const down = H > W, long = down ? H : W, front = breeze.at * (long + SOFT + 8) - 4;
  const a = Math.max(0, Math.floor((front - SOFT - 5) * K)), b = Math.min(down ? ny : nx, Math.ceil((front + 5) * K));
  const rate = 1 - Math.exp(-dt * 7 * (long + SOFT) / (SOFT * CROSSING));
  if (b > a) {
    const x0 = down ? 0 : a, x1 = down ? nx : b, y0 = down ? a : 0, y1 = down ? b : ny;
    for (let j = y0; j < y1; j++) for (let i = x0, n = x0 + j * nx; i < x1; i++, n++) {
      if (stone[n] > 0) continue;
      const x = (i + .5) / K, y = (j + .5) / K, along = down ? y : x, across = down ? x : y;
      const behind = front + 2.5 * Math.sin(across * .13) + 1.5 * Math.sin(across * .31 + 2) - along;
      if (behind > 0) height[n] += (levelAt(x, y) + (((n * 7919) % 97) / 97 - .5) * .05 - height[n]) * rate * clamp(behind / 6, 0, 1);
    }
    touched(x0, y0, x1 - 1, y1 - 1);
  }
  if (breeze.at >= 1) breeze.at = -1;
  return true;
}
