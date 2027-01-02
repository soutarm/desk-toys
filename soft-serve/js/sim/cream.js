// The ice cream: a thick, sticky rope, made of beads that each hold on to the one before. They fall slowly, pile up on each other and stick where they land.
// Where a finger gets at it, it breaks up: those beads come loose, and are then soft lumps that cling to each other, smear, and take on each other's colours.
// Places are along the belt, so that whatever lies on it goes with it. A bead that has come to rest costs nothing until something touches it.
import {clamp} from '../config.js';
import {scoops} from '../looks.js';
import {EDGE, NOZZLE, STEP, outOf} from './place.js';

export const MOST = 3400, THICK = .128, LINK = .08;          // MOST: beads. LINK: from one to the next
const APART = .18, GRAVITY = 9, DRAG = 5.1, SLICE = 1 / 120, CELL = .2, SLOTS = 8192, LOOSE = 1.9, SNAP = 2.7, SHORT = 7, CLING = .27, DROP = 400;       // APART: how close two parts of the rope can lie. LOOSE, SNAP: how far it can be drawn out before it pulls, and before it breaks. SHORT: a shorter piece than this is a lump. CLING: how far apart loose ones still pull together.
const many = (k = 1, Kind = Float32Array) => new Kind(MOST * k);
export const cream = {n: 0, at: many(3), colours: many(3), joined: many(1, Uint8Array), still: many(1, Uint8Array), set: many(1, Uint8Array), loose: many(1, Uint8Array), out: many(3), other: many(3), side: many(3), from: Infinity, to: -1, dropped: 0};       // joined: to the one before. still: 0 moving, 1 resting, 2 resting on the desk. set: which three colours it was poured in, and colours: how much of each, or the colour itself once it is loose. out: the way out of the lump it is in, other: how the colour next to it differs, and side: which side that is on. All kept for drawing. from, to: which have changed since they were last drawn
const speed = many(3), calm = many(), pulled = many(), tired = many(), was = many(3), slot = many(1, Int32Array), grid = Array.from({length: SLOTS}, () => []);
const {at, colours, joined, still, loose} = cream; let moving = [], spare = 0; const spot = [0, 0, 0];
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
  if (cream.n >= MOST) forget(DROP); const i = cream.n++; at.set([x, y, z], i * 3); colours.set(shares, i * 3); cream.set[i] = set; speed.fill(0, i * 3, i * 3 + 3); loose[i] = 0; cream.out.fill(0, i * 3, i * 3 + 3); cream.other.fill(0, i * 3, i * 3 + 3); cream.side.fill(0, i * 3, i * 3 + 3); joined[i] = first || !i || loose[i - 1] ? 0 : 1; still[i] = 0; calm[i] = pulled[i] = tired[i] = 0; moving.push(i); enter(i); changed(i); return i;
}
export function forget(count) {                             // the oldest go first
  count = Math.min(count, cream.n); for (const [list, k] of [[at, 3], [colours, 3], [speed, 3], [joined, 1], [still, 1], [cream.set, 1], [loose, 1], [cream.out, 3], [cream.other, 3], [cream.side, 3], [calm, 1], [pulled, 1], [tired, 1]]) list.copyWithin(0, count * k, cream.n * k);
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
const palette = new Map(), three = set => palette.get(set) || palette.set(set, scoops(set)).get(set); let inNozzle = -1;
function loosen(i) {                                        // one bead comes away from its rope. Of several colours it takes mostly one, so that a twist breaks into a mix
  if (loose[i] || i === inNozzle) return; const a = i * 3, total = colours[a] + colours[a + 1] + colours[a + 2] || 1; let pick = (i * .618034) % 1 * total, k = 0; while (k < 2 && (pick -= colours[a + k]) > 0) k++;
  const all = three(cream.set[i]), shares = [0, 1, 2].map(c => colours[a + c] / total); for (let c = 0; c < 3; c++) colours[a + c] = all[k][c] * .7 + .3 * (all[0][c] * shares[0] + all[1][c] * shares[1] + all[2][c] * shares[2]); loose[i] = 1; const on = i + 1 < cream.n && joined[i + 1]; if (joined[i]) cut(i); if (on) cut(i + 1); changed(i); disturbed = true;
}
function cut(k) {                                           // parts the rope before a bead. What is left over on either side, if it is short, is a lump as well
  joined[k] = 0; changed(k - 1); changed(k);
  for (const from of [k - 1, k]) { let a = from, b = from; while (joined[a] && from - a < SHORT) a--; while (b + 1 < cream.n && joined[b + 1] && b - from < SHORT) b++; if (b - a + 1 < SHORT && !(b >= inNozzle - 1 && inNozzle >= 0)) for (let i = a; i <= b; i++) if (!loose[i]) { wake(i); loosen(i); } }
}
// The way out of the lump that a loose bead is in, for drawing. 0 long where there is nothing around it, and up to 1
const blend = new Float64Array(9);
export function outward(i) {
  const way = cream.out, {other, side} = cream, a = i * 3, x = cell(at[a]), y = cell(at[a + 1]), z = cell(at[a + 2]); let sx = 0, sy = 0, sz = 0, n = 0, much = 0; other[a] = other[a + 1] = other[a + 2] = 0; blend.fill(0);
  for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) for (const j of grid[key(x + p, y + q, z + r)]) { if (j === i) continue; const b = j * 3, dx = at[a] - at[b], dy = at[a + 1] - at[b + 1], dz = at[a + 2] - at[b + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > .1) continue; sx += dx; sy += dy; sz += dz; n++; if (loose[j] && d2 > .004) for (let c = 0; c < 3; c++) { const by = (colours[a + c] - colours[b + c]) / d2; blend[c] += by * dx; blend[3 + c] += by * dy; blend[6 + c] += by * dz; }
    if (loose[j]) { const u = colours[b] - colours[a], v = colours[b + 1] - colours[a + 1], w = colours[b + 2] - colours[a + 2], m = Math.abs(u) + Math.abs(v) + Math.abs(w); much += m; other[a] += u * m; other[a + 1] += v * m; other[a + 2] += w * m; } }
  if (much > .01) for (let c = 0; c < 3; c++) other[a + c] /= much; const size = other[a] ** 2 + other[a + 1] ** 2 + other[a + 2] ** 2, share = size > 1e-4 ? 1 / size / Math.max(n / 3, 1.6) : 0; for (let k = 0; k < 3; k++) side[a + k] = share * (blend[k * 3] * other[a] + blend[k * 3 + 1] * other[a + 1] + blend[k * 3 + 2] * other[a + 2]);
  const d = Math.hypot(sx, sy, sz) || 1, long = n ? Math.min(1, n / 5) * Math.min(1, d / n * 9) : 0; way[a] = sx / d * long; way[a + 1] = sy / d * long; way[a + 2] = sz / d * long;
}
// Off the cone: over its edge, or too far to the side to be part of a swirl. There it does not hang in ribbons, but drops off in dollops
function over(i) { const a = i * 3, y = at[a + 1], x = at[a] - Math.round(at[a] / STEP) * STEP, z = at[a + 2], d2 = x * x + z * z; return y < EDGE - .04 ? d2 > .14 : y < NOZZLE - .35 && d2 > .27; }
// Whatever rests on nothing any more, because what was under it has been taken away, starts to fall again
const held = many(1, Uint8Array), trail = many(1, Int32Array); let sinceLook = 0, disturbed = false;
function dropLoose() {
  let end = 0; held.fill(0, 0, cream.n); for (let i = 0; i < cream.n; i++) { if (!still[i]) continue; const a = i * 3; spot[0] = at[a]; spot[1] = at[a + 1] - .03; spot[2] = at[a + 2]; if (still[i] === 2 || outOf(spot, THICK * 1.25, where)) { held[i] = 1; trail[end++] = i; } }
  for (let k = 0; k < end; k++) {
    const i = trail[k], a = i * 3, x = cell(at[a]), y = cell(at[a + 1]), z = cell(at[a + 2]); for (const j of [i - 1, i + 1]) if (j >= 0 && j < cream.n && still[j] && !held[j] && joined[Math.max(i, j)]) { held[j] = 1; trail[end++] = j; }
    for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) for (const j of grid[key(x + p, y + q, z + r)]) { if (held[j] || !still[j]) continue; const b = j * 3, dx = at[a] - at[b], dy = at[a + 1] - at[b + 1], dz = at[a + 2] - at[b + 2]; if (dx * dx + dy * dy + dz * dz < .05) { held[j] = 1; trail[end++] = j; } }
  }
  for (let i = 0; i < cream.n; i++) if (still[i] && !held[i]) wake(i);
}
let where = 0;                                              // how far the belt has gone
const touched = many(1, Uint8Array);
function holdTogether(i) {
  for (const k of [i, i + 1]) {
    if (k >= cream.n || !joined[k] || k === i + 1 && !still[k]) continue; const d = span(k - 1, k);
    if (d > LINK * SNAP && k !== inNozzle) cut(k); else if (d > LINK * 2.1) { const other = k === i ? k - 1 : k; if (still[other] && pulled[i] > .02) { wake(other); pulled[other] = pulled[i] * .82; } }
  }
  if (i > 1 && joined[i] && joined[i - 1]) link(i - 2, i, LINK * 1.85, .22, LINK * 1.85);       // it does not like to fold sharply
}
function keepApart(i) {
  const a = i * 3, x = cell(at[a]), y = cell(at[a + 1]), z = cell(at[a + 2]);
  for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) {
    const list = grid[key(x + p, y + q, z + r)];
    for (let n = 0; n < list.length; n++) {
      const j = list[n], b = j * 3; if (j === i || Math.abs(i - j) < 4 && !loose[i] && !loose[j]) continue;
      const dx = at[a] - at[b], dy = at[a + 1] - at[b + 1], dz = at[a + 2] - at[b + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 < 1e-10) continue;
      if (d2 > APART * APART) {                             // loose ones cling together
        if (loose[i] && loose[j] && d2 < CLING * CLING) { const d = Math.sqrt(d2), k = (d - APART) / d * .035; at[a] -= dx * k; at[a + 1] -= dy * k; at[a + 2] -= dz * k; if (!still[j]) { at[b] += dx * k; at[b + 1] += dy * k; at[b + 2] += dz * k; } } continue;
      }
      if (pulled[i] && loose[i] && loose[j]) for (let c = 0; c < 3; c++) { const between = (colours[b + c] - colours[a + c]) * .006; colours[a + c] += between; colours[b + c] -= between; }          // stirring mixes them
      const d = Math.sqrt(d2), k = (APART - d) / d * (still[j] ? .7 : .35); at[a] += dx * k; at[a + 1] += dy * k; at[a + 2] += dz * k; if (!still[j]) { at[b] -= dx * k; at[b + 1] -= dy * k; at[b + 2] -= dz * k; }
      touched[i] = Math.max(touched[i], still[j] ? dy / d > .5 ? 2 : 1 : 0);
    }
  }
}
const REACH = .2;                                           // how wide a finger is
function push(i, finger, h) {                               // out of the way of a finger, which is as long as it needs to be
  const a = i * 3, [ox, oy, oz] = finger.from, [ux, uy, uz] = finger.way, x = at[a] - ox, y = at[a + 1] - oy, z = at[a + 2] - oz, t = x * ux + y * uy + z * uz, px = x - ux * t, py = y - uy * t, pz = z - uz * t, d = Math.hypot(px, py, pz) || 1e-4;
  if (d > REACH) return false; const go = Math.min(REACH - d, 5 * h) / d; at[a] += px * go; at[a + 1] += py * go; at[a + 2] += pz * go;
  const drag = .75 * (1 - d / REACH * .6); at[a] += finger.moved[0] * drag; at[a + 1] += finger.moved[1] * drag; at[a + 2] += finger.moved[2] * drag; pulled[i] = .2; loosen(i); return true;
}

function stirring(h) { if (fingers.size) for (const f of fingers.values()) if (f.pressed) disturbed = true; sinceLook += h; if (!disturbed || sinceLook < .12) return false; sinceLook = 0; disturbed = false; return true; }

// shifted: how far the belt has gone, to know where the machine is. held: the bead that is still in the nozzle, if there is one. Returns how much the fingers have stirred
function slice(h, shifted, held) {
  let stirred = 0; inNozzle = held; where = shifted; if (stirring(h)) dropLoose(); const slow = Math.exp(-DRAG * h);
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
    shift(i); changed(i); if (!loose[i] && over(i)) loosen(i);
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
