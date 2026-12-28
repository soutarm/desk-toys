// The liquid: a FLIP solver, where particles carry the liquid and a grid keeps it from being squashed.
// Particle positions are in grid cells and y points up. The first cell along each side is the glass.
// Toys and bubbles use world units, which stay the same size whatever the quality: R cells to the unit.
import {clamp} from '../config.js';
import {settings, state} from '../state.js';

const CELLS = 5600;               // size of the tank in world units, whatever the screen shape
const FINEST = 2.5;               // most cells per world unit the quality slider can ask for
const PPC = 3.3;                  // particles per full cell
const PACK = 1.07;                // resting liquid packs a little tighter than its rest density
const MIND = 0.5;                 // particles are pushed this far apart, in cells
const VMAX = 420;                 // top speed
const WARM = 0.95, OVER = 1.7;    // pressure solve: how much of the last step to reuse, and over-relaxation
const EDGE = 1 / 0.875;
export const MAX_PARTICLES = Math.ceil(CELLS * FINEST * PPC * 0.84);

const perParticle = () => new Float32Array(MAX_PARTICLES);
export const px = perParticle(), py = perParticle(), vx = perParticle(), vy = perParticle();
export const oldVx = perParticle(), oldVy = perParticle();    // speed before the last step
export const foam = perParticle();
export let count = 0;             // particles in use
export let W = 0, H = 0;          // tank size in world units
export let gW = 0, gH = 0;        // tank size in cells
export let R = 1;
export let quality = 1;           // in use now: settings.quality is what has been asked for
export let ny = 0;                // cell (i, j) is at i * ny + j
export let solid, type;           // per cell: is it glass, does it hold liquid
let nx = 0, u, v, u0, v0, wu, wv, dens, pres, fluid;
let hn, hnx, hny, hStart;
const hIds = new Int32Array(MAX_PARTICLES);
let iters = 20;                   // pressure passes, tuned to what the device can manage

function shape(w, h) {
  R = Math.sqrt(quality);
  gW = Math.max(24, Math.round(Math.sqrt(CELLS * quality * w / h)));
  gH = Math.round(CELLS * quality / gW);
  W = gW / R; H = gH / R;
  nx = gW + 2; ny = gH + 2;
  const n = nx * ny;
  [u, v, u0, v0, wu, wv, dens, pres] = Array.from({length: 8}, () => new Float32Array(n));
  solid = new Uint8Array(n); type = new Uint8Array(n); fluid = new Int32Array(n);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++)
    solid[i * ny + j] = i && j && i < nx - 1 && j < ny - 1 ? 0 : 1;
  hnx = Math.ceil(nx / MIND) + 1; hny = Math.ceil(ny / MIND) + 1; hn = hnx * hny;
  hStart = new Int32Array(hn + 1);
}
const particlesFor = f => Math.min(MAX_PARTICLES, Math.round(gW * gH * PPC * (f * PACK + .004)));

// A new tank, with a settled pool at the bottom. f is how full it is, 0 to 1.
export function fillTank(w, h, f) {
  quality = settings.quality; shape(w, h);
  count = particlesFor(f);
  for (let k = 0; k < count; k++) {
    px[k] = 1 + Math.random() * gW;
    py[k] = 1 + Math.random() * gH * f;
    vx[k] = vy[k] = foam[k] = 0;
  }
}
// Pours in from above, or drains at random
export function setFill(f, gx, gy) {
  const t = particlesFor(f), m = Math.hypot(gx, gy) || 1;
  while (count > t) {
    const k = Math.random() * count | 0; count--;
    px[k] = px[count]; py[k] = py[count]; vx[k] = vx[count]; vy[k] = vy[count]; foam[k] = foam[count];
  }
  while (count < t) {
    const a = (Math.random() - .5) * .3, b = .42 + Math.random() * .06;
    px[count] = 1 + gW * clamp(.5 - gx / m * b + gy / m * a, .01, .99);
    py[count] = 1 + gH * clamp(.5 - gy / m * b - gx / m * a, .01, .99);
    vx[count] = gx * .1; vy[count] = gy * .1; foam[count] = 0; count++;
  }
}
// The page turned or changed shape. The liquid stays put on the glass: quarter is how many quarter turns to undo.
// Returns a function that moves anything else in the tank (x, y, vx, vy) the same way.
export function reshape(w, h, quarter) {
  const oW = W, oH = H, ogW = gW, ogH = gH, oR = R, c = [1, 0, -1, 0][quarter], s = [0, 1, 0, -1][quarter];
  shape(w, h);
  for (let k = 0; k < count; k++) {
    const a = (px[k] - 1) / ogW - .5, b = (py[k] - 1) / ogH - .5, p = vx[k] * R / oR, q = vy[k] * R / oR;
    px[k] = 1 + gW * (.5 + a * c - b * s); py[k] = 1 + gH * (.5 + a * s + b * c);
    vx[k] = p * c - q * s; vy[k] = p * s + q * c;
  }
  return o => {
    const a = (o.x - 1) / oW - .5, b = (o.y - 1) / oH - .5, p = o.vx, q = o.vy;
    o.x = 1 + W * (.5 + a * c - b * s); o.y = 1 + H * (.5 + a * s + b * c);
    o.vx = p * c - q * s; o.vy = p * s + q * c;
  };
}

// The quality setting changed: the same liquid, with more or fewer particles
export function refine(w, h) {
  const before = R; quality = settings.quality;
  const carry = reshape(w, h, 0);
  const t = Math.min(MAX_PARTICLES, Math.round(count * (R / before) ** 2)), had = count;
  while (count > t) { const k = Math.random() * count | 0; count--; for (const f of [px, py, vx, vy, foam]) f[k] = f[count]; }
  while (count < t) {
    const k = Math.random() * had | 0;
    px[count] = clamp(px[k] + (Math.random() - .5) * R / before, 1.02, gW + .98); py[count] = clamp(py[k] + (Math.random() - .5) * R / before, 1.02, gH + .98);
    vx[count] = vx[k]; vy[count] = vy[k]; foam[count] = foam[k]; count++;
  }
  return carry;
}

// Spend more passes when there is time to spare, fewer when frames run long. cost: milliseconds per frame.
export function tune(cost) {
  if (cost > 11 && iters > 12) iters--; else if (cost < 7 && iters < clamp(20 * R, 16, 30)) iters++;
}

function separate() {
  hStart.fill(0);
  const inv = 1 / MIND;
  for (let k = 0; k < count; k++) hStart[(px[k] * inv | 0) * hny + (py[k] * inv | 0)]++;
  let sum = 0;
  for (let c = 0; c < hn; c++) { sum += hStart[c]; hStart[c] = sum; }
  hStart[hn] = sum;
  for (let k = 0; k < count; k++) hIds[--hStart[(px[k] * inv | 0) * hny + (py[k] * inv | 0)]] = k;
  for (let k = 0; k < count; k++) {
    const ci = px[k] * inv | 0, cj = py[k] * inv | 0;
    const i0 = Math.max(ci - 1, 0), i1 = Math.min(ci + 1, hnx - 1), j0 = Math.max(cj - 1, 0), j1 = Math.min(cj + 1, hny - 1);
    for (let i = i0; i <= i1; i++) for (let q = hStart[i * hny + j0], e = hStart[i * hny + j1 + 1]; q < e; q++) {
      const o = hIds[q]; if (o === k) continue;
      let dx = px[o] - px[k], dy = py[o] - py[k], d2 = dx * dx + dy * dy;
      if (d2 >= MIND * MIND) continue;
      if (d2 < 1e-8) { dx = Math.random() * .01 + .001; dy = Math.random() * .01; d2 = dx * dx + dy * dy; }
      const d = Math.sqrt(d2), s = .5 * (MIND - d) / d;
      dx *= s; dy *= s;
      px[k] -= dx; py[k] -= dy; px[o] += dx; py[o] += dy;
    }
  }
}
function walls() {
  const a = 1.02, r = gW + .98, t = gH + .98;
  for (let k = 0; k < count; k++) {
    if (px[k] < a) { px[k] = a; vx[k] = 0; } else if (px[k] > r) { px[k] = r; vx[k] = 0; }
    if (py[k] < a) { py[k] = a; vy[k] = 0; } else if (py[k] > t) { py[k] = t; vy[k] = 0; }
  }
}
function toGrid(f, w, q, ox, oy) {
  f.fill(0); w.fill(0);
  for (let k = 0; k < count; k++) {
    const x = px[k] - ox, y = py[k] - oy, i = x | 0, j = y | 0, a = x - i, b = y - j, c = i * ny + j, s = q[k];
    const w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = a * b, w3 = (1 - a) * b;
    f[c] += s * w0; w[c] += w0; f[c + ny] += s * w1; w[c + ny] += w1;
    f[c + ny + 1] += s * w2; w[c + ny + 1] += w2; f[c + 1] += s * w3; w[c + 1] += w3;
  }
  for (let c = 0; c < f.length; c++) if (w[c] > 0) f[c] /= w[c];
}
function fromGrid(f, f0, w, q, ox, oy, keep) {
  for (let k = 0; k < count; k++) {
    const x = px[k] - ox, y = py[k] - oy, i = x | 0, j = y | 0, a = x - i, b = y - j, c = i * ny + j;
    const w0 = w[c] > 0 ? (1 - a) * (1 - b) : 0, w1 = w[c + ny] > 0 ? a * (1 - b) : 0;
    const w2 = w[c + ny + 1] > 0 ? a * b : 0, w3 = w[c + 1] > 0 ? (1 - a) * b : 0, s = w0 + w1 + w2 + w3;
    if (s <= 0) continue;
    const pic = (w0 * f[c] + w1 * f[c + ny] + w2 * f[c + ny + 1] + w3 * f[c + 1]) / s;
    const old = (w0 * f0[c] + w1 * f0[c + ny] + w2 * f0[c + ny + 1] + w3 * f0[c + 1]) / s;
    q[k] = pic + keep * (q[k] - old);
  }
}
export function step(dt, gx, gy) {
  const top = VMAX * R, drag = 1 - (.35 + 1.7 * state.calm) * dt;
  for (let k = 0; k < count; k++) {
    vx[k] = clamp((vx[k] + gx * dt) * drag, -top, top);
    vy[k] = clamp((vy[k] + gy * dt) * drag, -top, top);
    oldVx[k] = vx[k]; oldVy[k] = vy[k];
    px[k] += vx[k] * dt; py[k] += vy[k] * dt;
  }
  walls(); separate(); walls();

  dens.fill(0); type.fill(0);
  let nf = 0;
  for (let k = 0; k < count; k++) {
    const c = (px[k] | 0) * ny + (py[k] | 0);
    if (!type[c]) { type[c] = 1; fluid[nf++] = c; }
    const x = px[k] - .5, y = py[k] - .5, i = x | 0, j = y | 0, a = x - i, b = y - j, d = i * ny + j;
    dens[d] += (1 - a) * (1 - b); dens[d + ny] += a * (1 - b); dens[d + ny + 1] += a * b; dens[d + 1] += (1 - a) * b;
  }
  fluid.subarray(0, nf).sort();
  // cells along the glass only see part of the liquid around them: correct for it, or it packs in there and squirts
  for (let j = 1; j <= gH; j++) { dens[ny + j] *= EDGE; dens[gW * ny + j] *= EDGE; }
  for (let i = 1; i <= gW; i++) { dens[i * ny + 1] *= EDGE; dens[i * ny + gH] *= EDGE; }
  toGrid(u, wu, vx, 0, .5); toGrid(v, wv, vy, .5, 0);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const c = i * ny + j;
    if (solid[c] || (i && solid[c - ny])) u[c] = 0;
    if (solid[c] || (j && solid[c - 1])) v[c] = 0;
  }
  u0.set(u); v0.set(v);
  // Start from the last step's pressure, so a deep pool is held up properly even with few passes,
  // and sweep back and forth, so no side of the tank is always solved last.
  for (let c = 0; c < pres.length; c++) if (!type[c]) pres[c] = 0;
  for (let q = 0; q < nf; q++) {
    const c = fluid[q], p = pres[c] *= WARM;
    if (!solid[c - ny]) u[c] -= p; if (!solid[c + ny]) u[c + ny] += p;
    if (!solid[c - 1]) v[c] -= p; if (!solid[c + 1]) v[c + 1] += p;
  }
  for (let it = 0; it < iters; it++) for (let n = 0; n < nf; n++) {
    const c = fluid[it & 1 ? nf - 1 - n : n], l = 1 - solid[c - ny], r = 1 - solid[c + ny], b = 1 - solid[c - 1], t = 1 - solid[c + 1];
    let div = u[c + ny] - u[c] + v[c + 1] - v[c];
    const over = dens[c] - PPC;
    if (over > 0) div -= over * 1.2 * R;
    let p = -div / (l + r + b + t) * OVER;
    if (pres[c] + p < 0) p = -pres[c];            // liquid pushes, it never sucks
    pres[c] += p;
    u[c] -= l * p; u[c + ny] += r * p; v[c] -= b * p; v[c + 1] += t * p;
  }
  const keep = Math.pow(settings.flip, dt * 120) * (1 - .05 * Math.min(1, state.calm));   // at rest, stray jitter dies away
  fromGrid(u, u0, wu, vx, 0, .5, keep); fromGrid(v, v0, wv, vy, .5, 0, keep);
}

const sample = (f, x, y) => {
  const i = clamp(x | 0, 0, nx - 2), j = clamp(y | 0, 0, ny - 2), a = clamp(x - i, 0, 1), b = clamp(y - j, 0, 1), c = i * ny + j;
  return (f[c] * (1 - a) + f[c + ny] * a) * (1 - b) + (f[c + 1] * (1 - a) + f[c + ny + 1] * a) * b;
};
// What the toys feel at a point, in world units: how full it is, and which way the liquid runs.
export const full = (x, y) => sample(dens, (x - 1) * R + .5, (y - 1) * R + .5) / PPC;
export const flowX = (x, y) => sample(u, (x - 1) * R + 1, (y - 1) * R + .5) / R;
export const flowY = (x, y) => sample(v, (x - 1) * R + .5, (y - 1) * R + 1) / R;
// The same, but 0 to 1, and dry outside the glass
export const wet = (x, y) => x < 1 || y < 1 || x > W + 1 || y > H + 1 ? 0 : clamp(full(x, y), 0, 1);

// A finger drags the liquid along
export function stir(x, y, sx, sy) {
  const reach = 7 * R; x = (x - 1) * R + 1; y = (y - 1) * R + 1; sx *= R; sy *= R;
  for (let k = 0; k < count; k++) {
    const dx = px[k] - x, dy = py[k] - y, d = dx * dx + dy * dy;
    if (d < reach * reach) { const w = .5 * (1 - d / (reach * reach)); vx[k] += (sx - vx[k]) * w; vy[k] += (sy - vy[k]) * w; }
  }
}
