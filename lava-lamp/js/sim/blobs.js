// Which blob each bit of wax belongs to. The pool at the bottom is blob 0. The bulb warms one patch of the pool at a time,
// and that patch becomes a blob of its own: it clings to itself, only loosely to the rest, and so can pull away.
// A blob that has cooled and come back down melts into the pool again.
import {MAX_WAX, clamp, mix} from '../config.js';

export const MAX_BLOBS = 64;
const USUAL = 60;                // bits in a blob of ordinary size
const LANDED = 18;                // a cool blob whose middle is this low has come home
const POOL_KEEPS = .45;            // share of the wax that stays behind in the pool
export const HOT = .95;           // the warmth at which a blob is let go

export const blobOf = new Uint8Array(MAX_WAX);
export const blobs = Array.from({length: MAX_BLOBS}, () => ({size: 0, x: 0, y: 0, heat: 0, warming: false, age: 0, aside: 0}));      // aside: steps left or right to let another past
const touching = new Uint16Array(MAX_BLOBS * MAX_BLOBS);
export const meet = (a, b) => { touching[a < b ? a * MAX_BLOBS + b : b * MAX_BLOBS + a]++; };

// What has happened to the blobs since it was last asked for, for the sound: one pulled away, or two joined
const events = [];
const note = (kind, {size, x}) => { if (events.length < 8) events.push({kind, size, x}); };
export const takeEvents = () => events.splice(0);

let wait = 0, lastAt = 9;
export const setWait = seconds => { wait = seconds; };
const free = () => { for (let i = 1; i < MAX_BLOBS; i++) if (!blobs[i].size) return i; return 0; };
const melt = (from, to, count) => {
  for (let k = 0; k < count; k++) if (blobOf[k] === from) blobOf[k] = to;
  blobs[to].size += blobs[from].size; blobs[from].size = 0;
};

// Makes a blob of the pool's wax nearest to a point
export function gather(x, y, wanted, px, py, count) {
  const id = free(), near = [];
  if (!id) return 0;
  for (let k = 0; k < count; k++) if (!blobOf[k]) near.push([(px[k] - x) ** 2 + (py[k] - y) ** 2, k]);
  near.sort((a, b) => a[0] - b[0]); near.length = Math.min(near.length, wanted);
  if (near.length < 6) return 0;
  for (const [, k] of near) blobOf[k] = id;
  Object.assign(blobs[id], {size: near.length, x, y, heat: .3, warming: true, age: 0}); blobs[0].size -= near.length;
  return id;
}

// Adds up where every blob is and how warm
export function measure(px, py, heat, count) {
  for (const b of blobs) b.size = b.x = b.y = b.heat = 0;
  for (let k = 0; k < count; k++) { const b = blobs[blobOf[k]]; b.size++; b.x += px[k]; b.y += py[k]; b.heat += heat[k]; }
  for (const b of blobs) if (b.size) { b.x /= b.size; b.y /= b.size; b.heat /= b.size; }
}

// hurry: how much sooner than usual the next patch is warmed, as a wide floor has room for more at once.
// heightOf(x, y): how far above the bottom a point is. floorAt(t): the point t of the way along the bottom.
// alongOf(x, y): how far to one side a point is.
export function tendBlobs(dt, px, py, count, heightOf, floorAt, alongOf, hurry) {
  for (let i = 1; i < MAX_BLOBS; i++) {
    const b = blobs[i]; b.aside *= 1 - Math.min(1, dt * 2); if (!b.size) continue;
    b.age += dt;
    if (b.warming && b.heat > HOT - .06) { b.warming = false; note('part', b); }
    const onPool = touching[i] > 3; touching[i] = 0;
    if (!b.warming && (b.heat < .5 && heightOf(b.x, b.y) < LANDED || b.heat < .38 && onPool)) { note('join', b); melt(i, 0, count); }      // home again
    else if (b.size < 5) melt(i, 0, count);                                    // a crumb
  }
  // two blobs that rest against each other, about as warm as each other, become one
  for (let a = 1; a < MAX_BLOBS; a++) for (let b = a + 1; b < MAX_BLOBS; b++) {
    const n = touching[a * MAX_BLOBS + b]; if (!n) continue;
    touching[a * MAX_BLOBS + b] = 0;
    const A = blobs[a], B = blobs[b], small = Math.min(A.size, B.size);
    if (small && (A.heat - .5) * (B.heat - .5) < 0) {                          // one going up, one coming down: both make way
      const way = alongOf(A.x, A.y) < alongOf(B.x, B.y) ? -1 : 1, f = Math.min(1, dt * 4), t = small / (A.size + B.size);
      A.aside += (way * (A.size > B.size ? t : 1 - t) * 2 - A.aside) * f; B.aside += (-way * (B.size > A.size ? t : 1 - t) * 2 - B.aside) * f;
    }
    if (small && !A.warming && !B.warming && A.size + B.size < USUAL * 1.9 && Math.abs(A.heat - B.heat) < .12 && Math.random() < dt * .5 * Math.min(1, n / (3 + 2 * Math.sqrt(small)))) { note('join', B); melt(b, a, count); }
  }
  // time to warm another patch?
  const pool = blobs[0].size;
  wait -= dt * (1 + 4 * Math.max(0, pool / count - .45));                    // sooner when most of the wax is lying about
  if (wait > 0 || pool < Math.max(24, count * POOL_KEEPS)) return;
  let t = Math.random(); for (let i = 0; i < 4 && Math.abs(t - lastAt) < .28; i++) t = Math.random();
  const [x, y] = floorAt(mix(.12, .88, t));
  if (gather(x, y, Math.round(clamp(USUAL * (.55 + Math.random() * .8), 12, pool * .6)), px, py, count)) { lastAt = t; wait = (2.5 + 2.5 * Math.random()) / hurry; }
}

// Breaks everything into droplets. Neighbouring ones start at different warmths, so they part ways.
export function shatter(px, py, heat, count) {
  const ids = new Map(); let next = 1;
  for (let k = 0; k < count; k++) {
    const cell = (px[k] / 9 | 0) + ',' + (py[k] / 9 | 0);
    if (!ids.has(cell)) ids.set(cell, next++ % MAX_BLOBS);
    const id = blobOf[k] = ids.get(cell); heat[k] = .2 + .7 * ((id * 7) % 11) / 10;
  }
  measure(px, py, heat, count);
  for (const b of blobs) { b.warming = false; b.age = 0; }
  wait = 4;
}
