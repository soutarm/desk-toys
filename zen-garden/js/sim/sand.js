// The sand: how high it stands at every point, and how steep slopes slump
import {REST, clamp, crumb} from '../config.js';

const REPOSE = .7;                     // steepest slope that stands, rise over run: damp sand, about 35 degrees
const FLOW = .42;                      // how much of the extra slips each step
const STILL = .012;                    // a slip smaller than this is not worth another look, in units
const TILE = 16;                       // cells. Only tiles where something has moved are worked on.

export let W = 0, H = 0;               // size of the garden, in units
export let K = 4;                      // cells to a unit
export let nx = 0, ny = 0;             // size of the garden, in cells
export let height = new Float32Array(0);        // sand, in units above or below level
export let bed = new Float32Array(0);           // where the sand lies when it has been smoothed
export let stone = new Float32Array(0);         // rock, in units above level. 0: no rock here.
let awake = new Uint8Array(0), tx = 0, ty = 0, pass = 0;

// The part that has changed since the renderer last asked, in cells
const changed = {x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity};
export function takeChanged() {
  if (changed.x1 < changed.x0) return null;
  const box = {...changed};
  changed.x0 = changed.y0 = Infinity; changed.x1 = changed.y1 = -Infinity;
  return box;
}
export function touched(x0, y0, x1, y1) {       // tell everyone that these cells moved
  x0 = clamp(x0, 0, nx - 1); x1 = clamp(x1, 0, nx - 1); y0 = clamp(y0, 0, ny - 1); y1 = clamp(y1, 0, ny - 1);
  if (x0 < changed.x0) changed.x0 = x0; if (x1 > changed.x1) changed.x1 = x1;
  if (y0 < changed.y0) changed.y0 = y0; if (y1 > changed.y1) changed.y1 = y1;
  for (let j = y0 / TILE | 0; j <= (y1 / TILE | 0); j++) for (let i = x0 / TILE | 0; i <= (x1 / TILE | 0); i++) awake[i + j * tx] = 2;
}

// Level sand is not perfectly level: long, very low swells and a little roughness
function levelAt(x, y) {
  return REST + .07 * Math.sin(x * .11 + 1.3 * Math.sin(y * .07)) * Math.sin(y * .09 + 1.1 * Math.sin(x * .05)) + .045 * Math.sin(x * .31 + y * .17) * Math.sin(y * .27 - x * .12);
}

function allocate(w, h, k) {
  W = w; H = h; K = k; nx = Math.max(8, Math.round(w * k)); ny = Math.max(8, Math.round(h * k));
  height = new Float32Array(nx * ny); stone = new Float32Array(nx * ny);
  tx = Math.ceil(nx / TILE); ty = Math.ceil(ny / TILE); awake = new Uint8Array(tx * ty);
  bed = new Float32Array(nx * ny);
  for (let j = 0, i = 0; j < ny; j++) for (let x = 0; x < nx; x++, i++) bed[i] = levelAt((x + .5) / K, (j + .5) / K) + (crumb() - .5) * .05;
}
export function layFresh(w, h, k) {
  allocate(w, h, k);
  height.set(bed);
  touched(0, 0, nx - 1, ny - 1); awake.fill(0);
}

// The garden has a new shape. The sand keeps its place about the middle, turned with the phone, and what was
// off the edge is a mirror of what is beside it. Returns where a point has gone to.
// quarter: turns the picture makes on the screen, clockwise.
export function reshape(w, h, k, quarter) {
  const old = height, on = nx, om = ny, ow = W, oh = H, ok = K, c = [1, 0, -1, 0][quarter], s = [0, 1, 0, -1][quarter];
  allocate(w, h, k);
  const fold = (i, n) => { i %= 2 * n; if (i < 0) i += 2 * n; return i < n ? i : 2 * n - 1 - i; };
  // where cells meet the old ones exactly they are copied as they are, so turning the phone back and forth never blurs the sand
  const exact = ok === K, [mx, my] = [(nx - 1) / 2, (ny - 1) / 2];
  for (let j = 0, i = 0; j < ny; j++) for (let x = 0; x < nx; x++, i++) {
    const px = (x - mx) * ok / K, py = (j - my) * ok / K, u = px * c + py * s + (on - 1) / 2, v = -px * s + py * c + (om - 1) / 2;
    if (exact) { height[i] = old[fold(Math.floor(u + .5), on) + fold(Math.floor(v + .5), om) * on]; continue; }
    const iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv, x0 = fold(iu, on), x1 = fold(iu + 1, on), y0 = fold(iv, om) * on, y1 = fold(iv + 1, om) * on;
    height[i] = (old[x0 + y0] * (1 - fu) + old[x1 + y0] * fu) * (1 - fv) + (old[x0 + y1] * (1 - fu) + old[x1 + y1] * fu) * fv;
  }
  touched(0, 0, nx - 1, ny - 1);
  return (x, y) => { x -= ow / 2; y -= oh / 2; return [x * c - y * s + W / 2, x * s + y * c + H / 2]; };
}

// Sand on a slope that is too steep slips down it. Works outward from wherever something moved until all is still.
export function settle() {
  const across = REPOSE / K, corner = across * Math.SQRT2, back = pass++ & 1, sand = height, rock = stone, n1 = nx;
  let busy = 0;
  for (let n = 0; n < awake.length; n++) {
    const t = back ? awake.length - 1 - n : n;
    if (!awake[t]) continue;
    awake[t]--; busy++;
    const x0 = t % tx * TILE, y0 = (t / tx | 0) * TILE, x1 = Math.min(x0 + TILE, nx), y1 = Math.min(y0 + TILE, ny), left = x0 ? x0 : 1, right = Math.min(x1, nx - 1), low = Math.min(y1, ny - 1);
    let moved = 0, edge = 0;
    for (let j = y0; j < low; j++) for (let q = left; q < right; q++) {
      const x = back ? left + right - 1 - q : q, i = x + j * n1;
      let h = sand[i];
      const r = h - sand[i + 1], dl = h - sand[i + n1 - 1], d = h - sand[i + n1], dr = h - sand[i + n1 + 1];
      if (r < across && -r < across && d < across && -d < across && dl < corner && -dl < corner && dr < corner && -dr < corner) continue;       // nearly every cell stops here
      if (rock[i] > 0) continue;
      let went = 0;
      for (let k = 0; k < 4; k++) {
        const o = k ? i + n1 - 2 + k : i + 1, limit = k === 0 || k === 2 ? across : corner, gap = h - sand[o];
        if ((gap > limit || gap < -limit) && !(rock[o] > 0)) { const m = (gap > 0 ? gap - limit : gap + limit) * FLOW; h -= m; sand[o] += m; went = Math.max(went, m, -m); }
      }
      if (went) { sand[i] = h; if (went > moved) moved = went; if (went > STILL && (x === x0 || x === x1 - 1 || j === y0 || j === y1 - 1)) edge = 1; }
    }
    if (moved > STILL) touched(x0 - edge, y0 - edge, x1 - 1 + edge, y1 - 1 + edge);
  }
  return busy;
}
