// What touches the sand: a tooth or ball that ploughs a groove, and a board that levels.
// Sand is moved, not made: whatever is dug out is laid beside and ahead of the tool.
import {crumb} from '../config.js';
import {height, stone, nx, ny, K, bed, touched} from './sand.js';

const most = 128 * 128;
const share = new Float32Array(most);

// Ploughs from a to b. radius: half the groove. depth: how deep. reach: how far out the dug sand lands.
// ahead: how much of it is pushed in front. rough: 0 for a clean ridge to 1 for a crumbly one.
export function plough(ax, ay, bx, by, {radius, depth, reach, ahead, rough}) {
  ax = ax * K - .5; ay = ay * K - .5; bx = bx * K - .5; by = by * K - .5;
  const r = radius * K, out = reach * K, far = out + 1;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - far)), x1 = Math.min(nx - 1, Math.ceil(Math.max(ax, bx) + far));
  const y0 = Math.max(0, Math.floor(Math.min(ay, by) - far)), y1 = Math.min(ny - 1, Math.ceil(Math.max(ay, by) + far));
  if (x1 < x0 || y1 < y0 || (x1 - x0 + 1) * (y1 - y0 + 1) > most) return;
  const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy), ux = length ? dx / length : 0, uy = length ? dy / length : 0;
  const inner = r * .72, middle = (inner + out) / 2, half = (out - inner) / 2;
  const sand = height, rock = stone, wide = nx, r2 = r * r, out2 = out * out;
  let dug = 0, total = 0;
  for (let y = y0, n = 0; y <= y1; y++) for (let x = x0, i = x0 + y * wide; x <= x1; x++, n++, i++) {
    share[n] = 0;
    const px = x - ax, py = y - ay, run = px * ux + py * uy, along = run < 0 ? 0 : run > length ? length : run, ex = px - ux * along, ey = py - uy * along, d2 = ex * ex + ey * ey;
    if (d2 >= out2 || rock[i] > 0) continue;
    if (d2 < r2) {
      const floor = depth * (1.12 * d2 / r2 - 1), h = sand[i];
      if (h > floor) { dug += h - floor; sand[i] = floor; }
    }
    const d = Math.sqrt(d2);
    if (d > inner) {
      const q = (d - middle) / half, front = length ? Math.max(-1, (run - length) / d) : 0;
      const w = (1 - q * q) * (front > 0 ? 1 + (ahead - 1) * front : 1 + front * .8) * (1 - rough * .7 + rough * 1.4 * crumb());
      share[n] = w; total += w;
    }
  }
  if (total > 0 && dug > 0) {
    const each = dug / total;
    for (let y = y0, n = 0; y <= y1; y++) for (let x = x0, i = x0 + y * wide; x <= x1; x++, n++, i++) if (share[n]) sand[i] += share[n] * each;
  }
  touched(x0, y0, x1, y1);
}

// Draws a flat board along. It shaves the high parts, fills the low ones with what it has shaved, and pushes the rest ahead.
const bins = new Float32Array(400), spare = new Float32Array(400);
const under = new Int32Array(most), ahead = new Float32Array(most), bin = new Int16Array(most), flat = new Float32Array(most);
// strength: 1 levels at once, less leaves some of what was there. strew: sand left over is scattered where it was, not pushed ahead.
export function level(x, y, angle, {width, thickness, step, strength = 1, strew = false}) {
  const c = Math.cos(angle), s = Math.sin(angle), half = width / 2, back = thickness / 2 + step, front = thickness / 2, pile = front + (strew ? 0 : 2.6);
  const count = Math.min(bins.length, Math.ceil(width * K / 1.5)), long = Math.max(back, pile);
  const rx = Math.abs(c) * long + Math.abs(s) * half, ry = Math.abs(s) * long + Math.abs(c) * half;
  const x0 = Math.max(0, Math.floor((x - rx) * K)), x1 = Math.min(nx - 1, Math.ceil((x + rx) * K));
  const y0 = Math.max(0, Math.floor((y - ry) * K)), y1 = Math.min(ny - 1, Math.ceil((y + ry) * K));
  if (x1 < x0 || y1 < y0) return;
  bins.fill(0, 0, count);
  let found = 0;                                     // the cells under the board, worked out once and used by each step below
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const gx = (i + .5) / K, gy = (j + .5) / K, px = gx - x, py = gy - y, f = px * c + py * s, l = py * c - px * s, n = i + j * nx;
    if (l <= -half || l >= half || f <= -back || f >= pile || stone[n] > 0 || found >= most) continue;
    under[found] = n; ahead[found] = f; bin[found] = Math.min(count - 1, (l + half) / width * count | 0);
    flat[found++] = bed[n] - .05 + .02 * Math.sin(l * 5.1) + .02 * Math.sin(l * 2.3 + 1);             // the edge is not quite true, so it leaves faint streaks
  }
  for (let i = 0; i < found; i++) if (ahead[i] < front) { const n = under[i], d = (height[n] - flat[i]) * strength; if (d > 0) { bins[bin[i]] += d; height[n] -= d; } }
  const spread = () => { for (let i = 0; i < count; i++) spare[i] = (bins[Math.max(0, i - 1)] + bins[i] * 2 + bins[Math.min(count - 1, i + 1)]) / 4; bins.set(spare.subarray(0, count)); };
  spread();
  for (let i = 0; i < found; i++) if (ahead[i] < front && bins[bin[i]] > 0) { const n = under[i], d = Math.min((flat[i] - height[n]) * strength, bins[bin[i]]); if (d > 0) { height[n] += d; bins[bin[i]] -= d; } }
  spread(); spread();
  spare.fill(0, 0, count);                           // now how much of what is left each cell gets: all alike, or most of it close ahead of the board
  for (let i = 0; i < found; i++) { flat[i] = strew ? 1 : ahead[i] >= front ? (1 - (ahead[i] - front) / (pile - front)) * (.7 + .6 * crumb()) : 0; spare[bin[i]] += flat[i]; }
  for (let i = 0; i < found; i++) if (flat[i] && bins[bin[i]] > 0) height[under[i]] += bins[bin[i]] * flat[i] / spare[bin[i]];
  touched(x0, y0, x1, y1);
}
