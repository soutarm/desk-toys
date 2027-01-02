// The ice cream: a thick, sticky rope, made of beads that each hold on to the one before. They fall slowly, pile up on each other, stick where they land, and can be pushed by fingers.
// Places are along the belt, so that whatever lies on it goes with it. A bead that has come to rest costs nothing until something touches it.
import {clamp} from '../config.js';
import {outOf} from './place.js';

export const MOST = 3400, THICK = .128, LINK = .08;          // MOST: beads. LINK: from one to the next
const APART = .18, GRAVITY = 9, DRAG = 5.1, SLICE = 1 / 120, CELL = .2, SLOTS = 8192, LOOSE = 1.9, SNAP = 3.4, DROP = 400;       // APART: how close two parts of the rope can lie. LOOSE, SNAP: how far it can be drawn out before it pulls, and before it breaks.
const many = (k = 1, Kind = Float32Array) => new Kind(MOST * k);
export const cream = {n: 0, at: many(3), colours: many(3), joined: many(1, Uint8Array), still: many(1, Uint8Array), set: many(1, Uint8Array), from: Infinity, to: -1, dropped: 0};       // joined: to the one before. still: 0 moving, 1 resting, 2 resting on the desk. set: which three colours it was poured in, and colours: how much of each. from, to: which have changed since they were last drawn
const speed = many(3), calm = many(), pulled = many(), tired = many(), was = many(3), slot = many(1, Int32Array), grid = Array.from({length: SLOTS}, () => []);
const {at, colours, joined, still} = cream; let moving = [], spare = 0; const spot = [0, 0, 0];
export const fingers = new Map();                           // for each: a line through the scene, as a place and a direction, and how much it has moved

const key = (x, y, z) => ((Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0) % SLOTS, cell = v => Math.floor(v / CELL);
const slotOf = i => key(cell(at[i * 3]), cell(at[i * 3 + 1]), cell(at[i * 3 + 2]));
function enter(i) { const k = slotOf(i); slot[i] = k; grid[k].push(i); }
function leave(i) { const list = grid[slot[i]], k = list.indexOf(i); if (k >= 0) { list[k] = list[list.length - 1]; list.pop(); } }
function shift(i) { const k = slotOf(i); if (k !== slot[i]) { leave(i); slot[i] = k; grid[k].push(i); } }
const changed = i => { if (i < cream.from) cream.from = i; if (i > cream.to) cream.to = i; };
function wake(i) { if (!still[i]) return; still[i] = 0; calm[i] = tired[i] = 0; speed[i * 3] = speed[i * 3 + 1] = speed[i * 3 + 2] = 0; moving.push(i); }

// A new bead. first: it starts a new rope
export function add(x, y, z, shares, first, set = 0) {
  if (cream.n >= MOST) forget(DROP); const i = cream.n++; at.set([x, y, z], i * 3); colours.set(shares, i * 3); cream.set[i] = set; speed.fill(0, i * 3, i * 3 + 3); joined[i] = first || !i ? 0 : 1; still[i] = 0; calm[i] = pulled[i] = tired[i] = 0; moving.push(i); enter(i); changed(i); return i;
}
export function forget(count) {                             // the oldest go first
  count = Math.min(count, cream.n); for (const [list, k] of [[at, 3], [colours, 3], [speed, 3], [joined, 1], [still, 1], [cream.set, 1], [calm, 1], [pulled, 1], [tired, 1]]) list.copyWithin(0, count * k, cream.n * k);
  cream.n -= count; cream.dropped += count; joined[0] = 0; rebuild();
}
export function rebuild() { for (const list of grid) list.length = 0; moving = []; for (let i = 0; i < cream.n; i++) { enter(i); if (!still[i]) moving.push(i); } cream.from = 0; cream.to = Math.max(cream.n - 1, 0); }
export function wipe() { cream.dropped += cream.n; cream.n = 0; rebuild(); }          // all clean
export function slideDesk(d) { for (let i = 0; i < cream.n; i++) if (still[i] === 2) { at[i * 3] -= d; shift(i); changed(i); } }          // the belt has moved by d, but the desk has not

// How high it is piled at a place on the belt, and how much of it is there
export function pileAt(x, reach, low) { let high = 0, count = 0; for (let i = 0; i < cream.n; i++) { if (!still[i]) continue; const a = at[i * 3] - x, c = at[i * 3 + 2], b = at[i * 3 + 1]; if (a * a + c * c < reach * reach && b > low) { count++; if (b > high) high = b; } } return {high, count}; }

function link(i, j, want, grip, most = Infinity) {          // brings two beads to the right distance. Returns how far apart they were
  const a = i * 3, b = j * 3, x = at[b] - at[a], y = at[b + 1] - at[a + 1], z = at[b + 2] - at[a + 2], d = Math.hypot(x, y, z) || 1e-5; if (d > most) return d;
  const u = still[i] ? 0 : 1, v = still[j] ? 0 : 1, sum = u + v; if (!sum) return d; const k = (d - want) / d * grip / sum;
  at[a] += x * k * u; at[a + 1] += y * k * u; at[a + 2] += z * k * u; at[b] -= x * k * v; at[b + 1] -= y * k * v; at[b + 2] -= z * k * v; return d;
}
// The rope can be drawn out to nearly twice as long. It does not like to be shorter.
function span(i, j) { const a = i * 3, b = j * 3, d = Math.hypot(at[b] - at[a], at[b + 1] - at[a + 1], at[b + 2] - at[a + 2]); if (d < LINK * .95) link(i, j, LINK * .95, .7); else if (d > LINK * LOOSE) link(i, j, LINK * LOOSE, .8); return d; }
function long(k) { if (k + 7 >= cream.n || k < 7) return false; for (let i = 1; i < 7; i++) if (!joined[k - i] || !joined[k + i]) return false; return true; }        // it never breaks into crumbs
const touched = many(1, Uint8Array);
function holdTogether(i) {
  for (const k of [i, i + 1]) {
    if (k >= cream.n || !joined[k] || k === i + 1 && !still[k]) continue; const d = span(k - 1, k);
    if (d > LINK * SNAP && long(k)) { joined[k] = 0; changed(k); changed(k - 1); } else if (d > LINK * 2.1) { const other = k === i ? k - 1 : k; if (still[other] && pulled[i] > .02) { wake(other); pulled[other] = pulled[i] * .82; } }
  }
  if (i > 1 && joined[i] && joined[i - 1]) link(i - 2, i, LINK * 1.85, .22, LINK * 1.85);       // it does not like to fold sharply
}
function keepApart(i) {
  const a = i * 3, x = cell(at[a]), y = cell(at[a + 1]), z = cell(at[a + 2]);
  for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) {
    const list = grid[key(x + p, y + q, z + r)];
    for (let n = 0; n < list.length; n++) {
      const j = list[n], b = j * 3; if (j === i || Math.abs(i - j) < 4) continue;
      const dx = at[a] - at[b], dy = at[a + 1] - at[b + 1], dz = at[a + 2] - at[b + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > APART * APART || d2 < 1e-10) continue;
      const d = Math.sqrt(d2), k = (APART - d) / d * (still[j] ? .7 : .35); at[a] += dx * k; at[a + 1] += dy * k; at[a + 2] += dz * k; if (!still[j]) { at[b] -= dx * k; at[b + 1] -= dy * k; at[b + 2] -= dz * k; }
      touched[i] = Math.max(touched[i], still[j] ? dy / d > .5 ? 2 : 1 : 0);
    }
  }
}
const REACH = .2;                                           // how wide a finger is
function push(i, finger, h) {                               // out of the way of a finger, which is as long as it needs to be
  const a = i * 3, [ox, oy, oz] = finger.from, [ux, uy, uz] = finger.way, x = at[a] - ox, y = at[a + 1] - oy, z = at[a + 2] - oz, t = x * ux + y * uy + z * uz, px = x - ux * t, py = y - uy * t, pz = z - uz * t, d = Math.hypot(px, py, pz) || 1e-4;
  if (d > REACH) return false; const go = Math.min(REACH - d, 5 * h) / d; at[a] += px * go; at[a + 1] += py * go; at[a + 2] += pz * go;
  const drag = .75 * (1 - d / REACH * .6); at[a] += finger.moved[0] * drag; at[a + 1] += finger.moved[1] * drag; at[a + 2] += finger.moved[2] * drag; pulled[i] = .2; return true;
}

// shifted: how far the belt has gone, to know where the machine is. held: the bead that is still in the nozzle, if there is one. Returns how much the fingers have stirred
function slice(h, shifted, held) {
  let stirred = 0; const slow = Math.exp(-DRAG * h);
  for (const finger of fingers.values()) {                  // wakes whatever it reaches
    if (finger.pressed) for (let i = 0; i < cream.n; i++) { if (!still[i]) continue; const a = i * 3, x = at[a] - finger.from[0]; const y = at[a + 1] - finger.from[1], z = at[a + 2] - finger.from[2], [ux, uy, uz] = finger.way, t = x * ux + y * uy + z * uz, d2 = x * x + y * y + z * z - t * t; if (d2 < REACH * REACH * .9) { wake(i); pulled[i] = .2; } }
  }
  for (const i of moving) {
    const a = i * 3; was[a] = at[a]; was[a + 1] = at[a + 1]; was[a + 2] = at[a + 2]; touched[i] = 0; pulled[i] = Math.max(0, pulled[i] - h); if (i === held) continue;
    speed[a + 1] -= GRAVITY * h; for (let k = 0; k < 3; k++) { speed[a + k] *= slow; at[a + k] += clamp(speed[a + k], -5, 5) * h; }
    for (const finger of fingers.values()) if (finger.pressed && push(i, finger, h)) stirred++;
  }
  for (let pass = 0; pass < 4; pass++) {
    for (const i of moving) if (i !== held) holdTogether(i); for (const i of moving) { if (i === held) continue; keepApart(i); const a = i * 3; spot[0] = at[a]; spot[1] = at[a + 1]; spot[2] = at[a + 2]; const hit = outOf(spot, THICK, shifted); if (hit) { at[a] = spot[0]; at[a + 1] = spot[1]; at[a + 2] = spot[2]; touched[i] = hit === 2 ? Math.max(touched[i], 1) : hit === 3 ? 3 : Math.max(touched[i], 2); } }
  }
  let some = false;
  for (const i of moving) {
    const a = i * 3; if (i === held) { at[a] = was[a]; at[a + 1] = was[a + 1]; at[a + 2] = was[a + 2]; continue; }
    const grip = touched[i] > 1 ? Math.exp(-45 * h) : touched[i] ? Math.exp(-7 * h) : 1, most = pulled[i] ? 5 : 1.9; let fast = 0;            // it is too thick to be thrown
    for (let k = 0; k < 3; k++) { const v = clamp((at[a + k] - was[a + k]) / h, -most, most) * grip; speed[a + k] = v; fast += v * v; }
    tired[i] = pulled[i] ? 0 : tired[i] + h;
    if (!pulled[i] && fast < (touched[i] ? .12 : .03) * (1 + tired[i] * tired[i])) { calm[i] += h;           // one that hangs between others comes to rest as well. The longer it has been moving, the sooner it gives up.
      if (calm[i] > (touched[i] > 1 ? .07 : .5)) { still[i] = touched[i] === 3 ? 2 : 1; some = true; } } else calm[i] = Math.max(0, calm[i] - h * 2);
    shift(i); changed(i);
  }
  if (some) moving = moving.filter(i => !still[i]); return stirred;
}
export const busy = () => moving.length > 0;
export const inAir = () => { let n = 0; for (const i of moving) if (!touched[i]) n++; return n; };
export function step(dt, shifted, held = -1) {
  if (!moving.length && !fingers.size) return 0; spare = Math.min(spare + dt, .05); let stirred = 0; const first = fingers.size ? new Map([...fingers].map(([id, f]) => [id, f.moved])) : null, n = Math.floor(spare / SLICE);
  if (first) for (const f of fingers.values()) f.moved = f.moved.map(v => n ? v / n : v); for (; spare >= SLICE; spare -= SLICE) stirred += slice(SLICE, shifted, held);
  if (first) for (const [id, f] of fingers) f.moved = n ? [0, 0, 0] : first.get(id); return stirred;
}
