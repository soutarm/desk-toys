// The ice cream: a thick, sticky rope, made of beads that each hold on to the one before. They fall slowly, pile up on each other and stick where they land.
// Where a finger gets at it, it melts: those beads come loose, and then move like the wax in a lava lamp. They are slow, drag their neighbours along, never spring back, draw together into round blobs, and take on each other's colours.
// Places are along the belt, so that whatever lies on it goes with it. A bead that has come to rest costs nothing until something touches it.
import {clamp} from '../config.js';
import {scoops} from '../looks.js';
import {EDGE, NOZZLE, STEP, outOf} from './place.js';

export const MOST = 3400, THICK = .128, LINK = .08;          // MOST: beads. LINK: from one to the next
const APART = .18, GRAVITY = 9, DRAG = 5.1, SLICE = 1 / 120, CELL = .28, SLOTS = 8192, LOOSE = 1.9, SNAP = 2.7, SHORT = 7, NEAR = .155, CLING = .275, PULL = .0024, THICKNESS = 42, SLOW = 5, DROP = 400;       // APART: how close two parts of the rope can lie. LOOSE, SNAP: how far it can be drawn out before it pulls, and before it breaks. SHORT: a shorter piece than this is a lump. NEAR: how close loose ones lie. CLING, PULL: how far apart they still draw together, and how hard. THICKNESS: how much they drag each other along. SLOW: how much holds them back as they fall.
const many = (k = 1, Kind = Float32Array) => new Kind(MOST * k);
export const cream = {n: 0, at: many(3), colours: many(3), joined: many(1, Uint8Array), still: many(1, Uint8Array), set: many(1, Uint8Array), loose: many(1, Uint8Array), from: Infinity, to: -1, dropped: 0, changes: 0};       // joined: to the one before. still: 0 moving, 1 resting, 2 resting on the desk. set: which three colours it was poured in, and colours: how much of each, or the colour itself once it is loose. from, to: which have changed since they were last drawn. changes: goes up whenever something comes to rest or is taken away
const speed = many(3), calm = many(), pulled = many(), tired = many(), was = many(3), slot = many(1, Int32Array), grid = Array.from({length: SLOTS}, () => []);
const {at, colours, joined, still, loose} = cream; let moving = [], spare = 0; const spot = [0, 0, 0];
export const solids = [];                                   // round things that it has to go round, each with at and r: the cherries
export const shove = [0, 0];                                // the phone being shaken pushes at whatever moves: to the right, and up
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
  if (cream.n >= MOST) forget(DROP); const i = cream.n++; at.set([x, y, z], i * 3); colours.set(shares, i * 3); cream.set[i] = set; speed.fill(0, i * 3, i * 3 + 3); loose[i] = 0; joined[i] = first || !i || loose[i - 1] ? 0 : 1; still[i] = 0; calm[i] = pulled[i] = tired[i] = 0; moving.push(i); enter(i); changed(i); return i;
}
export function forget(count) {                             // the oldest go first
  count = Math.min(count, cream.n); for (const [list, k] of [[at, 3], [colours, 3], [speed, 3], [joined, 1], [still, 1], [cream.set, 1], [loose, 1], [calm, 1], [pulled, 1], [tired, 1]]) list.copyWithin(0, count * k, cream.n * k);
  cream.n -= count; cream.dropped += count; joined[0] = 0; rebuild();
}
export function rebuild() { for (const list of grid) list.length = 0; moving = []; for (let i = 0; i < cream.n; i++) { enter(i); if (!still[i]) moving.push(i); } cream.from = 0; cream.to = Math.max(cream.n - 1, 0); cream.changes++; }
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
  const all = three(cream.set[i]), shares = [0, 1, 2].map(c => colours[a + c] / total); for (let c = 0; c < 3; c++) colours[a + c] = all[k][c] * .88 + .12 * (all[0][c] * shares[0] + all[1][c] * shares[1] + all[2][c] * shares[2]); loose[i] = 1; const on = i + 1 < cream.n && joined[i + 1]; if (joined[i]) cut(i); if (on) cut(i + 1); changed(i); disturbed = true;
}
function cut(k) {                                           // parts the rope before a bead. What is left over on either side, if it is short, is a lump as well
  joined[k] = 0; changed(k - 1); changed(k);
  for (const from of [k - 1, k]) { let a = from, b = from; while (joined[a] && from - a < SHORT) a--; while (b + 1 < cream.n && joined[b + 1] && b - from < SHORT) b++; if (b - a + 1 < SHORT && !(b >= inNozzle - 1 && inNozzle >= 0)) for (let i = a; i <= b; i++) if (!loose[i]) { wake(i); loosen(i); } }
}
// Off the cone: over its edge, or too far to the side to be part of a swirl. There it does not hang in ribbons, but drops off in dollops. On top of a full swirl it does not pile up to the nozzle either, but melts and runs down
const touched = many(1, Uint8Array), FULL = EDGE + .84;
function over(i) { const a = i * 3, y = at[a + 1]; if (y > FULL && touched[i]) return true; const x = at[a] - Math.round(at[a] / STEP) * STEP, z = at[a + 2], d2 = x * x + z * z; return y < EDGE - .04 ? d2 > .14 : y < NOZZLE - .35 && d2 > .27; }
// Whatever rests on nothing any more, because what was under it has been taken away, starts to fall again
const held = many(1, Uint8Array), trail = many(1, Int32Array); let sinceLook = 0, disturbed = false;
function dropLoose() {
  let end = 0; held.fill(0, 0, cream.n); for (let i = 0; i < cream.n; i++) { if (!still[i]) continue; const a = i * 3; spot[0] = at[a]; spot[1] = at[a + 1] - .03; spot[2] = at[a + 2]; if (still[i] === 2 || outOf(spot, THICK * 1.25, where)) { held[i] = 1; trail[end++] = i; } }
  for (let k = 0; k < end; k++) {
    const i = trail[k], a = i * 3, x = cell(at[a]), y = cell(at[a + 1]), z = cell(at[a + 2]); for (const j of [i - 1, i + 1]) if (j >= 0 && j < cream.n && still[j] && !held[j] && joined[Math.max(i, j)]) { held[j] = 1; trail[end++] = j; }
    for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) for (const j of grid[key(x + p, y + q, z + r)]) { if (held[j] || !still[j]) continue; const b = j * 3, dx = at[a] - at[b], dy = at[a + 1] - at[b + 1], dz = at[a + 2] - at[b + 2]; if (dx * dx + dy * dy + dz * dz < .06) { held[j] = 1; trail[end++] = j; } }
  }
  for (let i = 0; i < cream.n; i++) if (still[i] && !held[i]) wake(i);
}
let where = 0;                                              // how far the belt has gone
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
      const j = list[n], b = j * 3; if (j === i || Math.abs(i - j) < 4 && !loose[j]) continue;
      const dx = at[a] - at[b], dy = at[a + 1] - at[b + 1], dz = at[a + 2] - at[b + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 > APART * APART || d2 < 1e-10) continue;
      const d = Math.sqrt(d2), k = (APART - d) / d * (still[j] ? .7 : .35); at[a] += dx * k; at[a + 1] += dy * k; at[a + 2] += dz * k; if (!still[j]) { at[b] -= dx * k; at[b + 1] -= dy * k; at[b + 2] -= dz * k; }
      touched[i] = Math.max(touched[i], still[j] ? dy / d > .5 ? 2 : 1 : 0);
    }
  }
}
// Loose beads work in pairs, which are looked up once for each picture: [one that moves, another that is near it]
// What is pressed starts to flow again, so that it runs down the swirl for as long as more comes, but by itself no more than FLOWING at once, for the sake of slower phones
const PAIRS = 90000, FLOWING = 320, CROWD = 22, one = new Int32Array(PAIRS), two = new Int32Array(PAIRS), sum = many(4), squeezed = many(3), crowd = many(); let pairs = 0;          // squeezed: how far squeeze has just moved each. crowd: how many are around it
function findPairs() {
  pairs = 0; const far = (CLING + .02) ** 2; for (const i of moving) crowd[i] = 0;
  for (const i of moving) {
    if (!loose[i]) continue; const a = i * 3, ax = at[a], ay = at[a + 1], az = at[a + 2], x = cell(ax), y = cell(ay), z = cell(az);
    for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (let r = -1; r <= 1; r++) {
      const list = grid[key(x + p, y + q, z + r)];
      for (let n = 0; n < list.length; n++) { const j = list[n]; if (j === i || j < i && !still[j] && loose[j]) continue; const b = j * 3, dx = ax - at[b], dy = ay - at[b + 1], dz = az - at[b + 2]; if (dx * dx + dy * dy + dz * dz < far && pairs < PAIRS) { one[pairs] = i; two[pairs++] = j; crowd[i]++; if (!still[j]) crowd[j]++; } }
    }
  }
}
function squeeze() {                                        // gives way slowly when pressed together, and draws together when not
  for (const i of moving) for (let k = 0; k < 3; k++) squeezed[i * 3 + k] = at[i * 3 + k];
  for (let n = 0; n < pairs; n++) {
    const i = one[n], j = two[n], a = i * 3, b = j * 3, dx = at[a] - at[b], dy = at[a + 1] - at[b + 1], dz = at[a + 2] - at[b + 2], d2 = dx * dx + dy * dy + dz * dz; if (still[i] || d2 > CLING * CLING || d2 < 1e-10) continue;
    const d = Math.sqrt(d2), near = loose[j] ? NEAR : APART, q = (d - near) / (CLING - near); if (!loose[j] && q > 0) continue; if (q < -.6 && still[j] && loose[j] && (pulled[i] || inNozzle >= 0 && at[b + 1] > EDGE && moving.length < FLOWING)) { const was = tired[j]; wake(j); tired[j] = was * .5; }
    const fixed = still[j] || !loose[j], k = (q < 0 ? (near - d) * .22 : -PULL * 4 * q * (1 - q) * clamp(1.5 - Math.max(crowd[i], fixed ? 0 : crowd[j]) / CROWD, 0, 1)) / d * (fixed ? 1.7 : 1); at[a] += dx * k; at[a + 1] += dy * k; at[a + 2] += dz * k; if (!fixed) { at[b] -= dx * k; at[b + 1] -= dy * k; at[b + 2] -= dz * k; }
    if (q < 0 && loose[j] && (pulled[i] || pulled[j])) for (let c = 0; c < 3; c++) { const between = (colours[b + c] - colours[a + c]) * .006; colours[a + c] += between; colours[b + c] -= between; }          // stirring mixes them
  }
  for (const i of moving) for (let k = 0; k < 3; k++) squeezed[i * 3 + k] = at[i * 3 + k] - squeezed[i * 3 + k];
}
function dragAlong(h) {                                     // each takes on the pace of those around it, and a finger pulls more of it along
  for (const i of moving) sum[i * 4] = sum[i * 4 + 1] = sum[i * 4 + 2] = sum[i * 4 + 3] = 0;
  for (let n = 0; n < pairs; n++) {
    const i = one[n], j = two[n], a = i * 3, b = j * 3, dx = at[a] - at[b], dy = at[a + 1] - at[b + 1], dz = at[a + 2] - at[b + 2], d2 = dx * dx + dy * dy + dz * dz; if (still[i] || d2 > CLING * CLING) continue; const much = 1 - Math.sqrt(d2) / CLING, rest = still[j], m = i * 4, k = j * 4;
    sum[m + 3] += rest ? much * .3 : much; if (rest) { if (loose[j] && pulled[i] > .05 && Math.hypot(speed[a], speed[a + 1], speed[a + 2]) > .12) { wake(j); pulled[j] = pulled[i] * .9; sum[k] = sum[k + 1] = sum[k + 2] = sum[k + 3] = 0; } continue; }
    sum[m] += speed[b] * much; sum[m + 1] += speed[b + 1] * much; sum[m + 2] += speed[b + 2] * much; if (loose[j]) { sum[k] += speed[a] * much; sum[k + 1] += speed[a + 1] * much; sum[k + 2] += speed[a + 2] * much; sum[k + 3] += much; }
  }
  for (const i of moving) { const all = sum[i * 4 + 3], a = i * 3; if (!loose[i] || !(all > 0)) continue; const t = 1 - Math.exp(-THICKNESS * all * h); for (let k = 0; k < 3; k++) speed[a + k] += (sum[i * 4 + k] / all - speed[a + k]) * t; }
}
const REACH = .2;                                           // how wide a finger is
function push(i, finger, h) {                               // out of the way of a finger, which is as long as it needs to be
  const a = i * 3, [ox, oy, oz] = finger.from, [ux, uy, uz] = finger.way, x = at[a] - ox, y = at[a + 1] - oy, z = at[a + 2] - oz, t = x * ux + y * uy + z * uz, px = x - ux * t, py = y - uy * t, pz = z - uz * t, d = Math.hypot(px, py, pz) || 1e-4;
  if (d > REACH) return false; const go = Math.min(REACH - d, (loose[i] ? 1.2 : 5) * h) / d; at[a] += px * go; at[a + 1] += py * go; at[a + 2] += pz * go;
  const drag = .9 * (1 - d / REACH * .5); at[a] += finger.moved[0] * drag; at[a + 1] += finger.moved[1] * drag; at[a + 2] += finger.moved[2] * drag; pulled[i] = .2; loosen(i); return true;
}

function stirring(h) { if (fingers.size) for (const f of fingers.values()) if (f.pressed) disturbed = true; sinceLook += h; if (!disturbed || sinceLook < .12) return false; sinceLook = 0; disturbed = false; return true; }

// shifted: how far the belt has gone, to know where the machine is. held: the bead that is still in the nozzle, if there is one. Returns how much the fingers have stirred
function slice(h, shifted, held) {
  let stirred = 0; inNozzle = held; where = shifted; if (stirring(h)) dropLoose(); const slow = Math.exp(-DRAG * h), slower = Math.exp(-SLOW * h);
  for (const finger of fingers.values()) {                  // wakes whatever it reaches
    if (finger.pressed) for (let i = 0; i < cream.n; i++) { if (!still[i]) continue; const a = i * 3, x = at[a] - finger.from[0]; const y = at[a + 1] - finger.from[1], z = at[a + 2] - finger.from[2], [ux, uy, uz] = finger.way, t = x * ux + y * uy + z * uz, d2 = x * x + y * y + z * z - t * t; if (d2 < REACH * REACH * .9) { wake(i); pulled[i] = .2; } }
  }
  for (const i of moving) {
    const a = i * 3; was[a] = at[a]; was[a + 1] = at[a + 1]; was[a + 2] = at[a + 2]; touched[i] = 0; pulled[i] = Math.max(0, pulled[i] - h); if (i === held) continue;
    speed[a] += shove[0] * h; speed[a + 1] += (shove[1] - GRAVITY) * h; for (let k = 0; k < 3; k++) { speed[a + k] *= loose[i] ? slower : slow; at[a + k] += clamp(speed[a + k], -5, 5) * h; }
    for (const finger of fingers.values()) if (finger.pressed && push(i, finger, h)) stirred++;
  }
  squeeze();
  for (let pass = 0; pass < 4; pass++) {
    for (const i of moving) if (i !== held && !loose[i]) holdTogether(i); for (const i of moving) { if (i === held) continue; if (!loose[i]) keepApart(i); else if (pass < 3) continue; const a = i * 3; spot[0] = at[a]; spot[1] = at[a + 1]; spot[2] = at[a + 2]; let hit = outOf(spot, THICK, shifted); for (const {at: [x, y, z], r} of solids) { const dx = spot[0] - x, dy = spot[1] - y, dz = spot[2] - z, d = Math.hypot(dx, dy, dz) || 1e-4; if (d < r) { const k = (r - d) / d * .6; spot[0] += dx * k; spot[1] += dy * k; spot[2] += dz * k; hit = hit || 2; } } if (hit) { at[a] = spot[0]; at[a + 1] = spot[1]; at[a + 2] = spot[2]; touched[i] = hit === 2 ? Math.max(touched[i], 1) : hit === 3 ? 3 : Math.max(touched[i], 2); } }
  }
  let some = false;
  for (const i of moving) {
    const a = i * 3; if (i === held) { at[a] = was[a]; at[a + 1] = was[a + 1]; at[a + 2] = was[a + 2]; continue; }
    const soft = loose[i], grip = touched[i] > 1 ? Math.exp(-(soft ? 11 : 45) * h) : touched[i] ? Math.exp(-7 * h) : 1, most = pulled[i] ? 5 : soft ? 2 : 1.9; let fast = 0;            // it is too thick to be thrown
    let back = 0;                                           // what squeezing has moved it by may slow it down, but never sets it going. So it gives way without springing back, as wax does and jelly does not.
    if (soft) { const x = squeezed[a], y = squeezed[a + 1], z = squeezed[a + 2], size = x * x + y * y + z * z; if (size > 1e-12) back = 1 - clamp(-((at[a] - was[a] - x) * x + (at[a + 1] - was[a + 1] - y) * y + (at[a + 2] - was[a + 2] - z) * z) / size, 0, 1); }
    for (let k = 0; k < 3; k++) { const v = clamp((at[a + k] - was[a + k] - (back ? squeezed[a + k] * back : 0)) / h, -most, most) * grip; speed[a + k] = v; fast += v * v; }
    tired[i] = pulled[i] ? 0 : tired[i] + h;
    if (!pulled[i] && fast < (soft ? .003 * (1 + tired[i] ** 3) : (touched[i] ? .12 : .03) * (1 + tired[i] * tired[i]))) { calm[i] += h;           // one that hangs between others comes to rest as well. The longer it has been moving, the sooner it gives up.
      if (calm[i] > (touched[i] > 1 && !soft ? .07 : .4)) { still[i] = touched[i] === 3 ? 2 : 1; some = true; } } else calm[i] = Math.max(0, calm[i] - h * 2);
    shift(i); changed(i); if (!loose[i] && over(i)) loosen(i);
  }
  dragAlong(h);
  if (some) { moving = moving.filter(i => !still[i]); cream.changes++; } return stirred;
}
// For melt.js, which moves beads that are at rest, and for the toppings. near, around: call back for each bead closer than far to a bead or a place, with the way from it and how far that is
export const near = (i, far, back) => around(at[i * 3], at[i * 3 + 1], at[i * 3 + 2], far, back, i);
export function around(x, y, z, far, back, but = -1) {
  for (let p = cell(x - far); p <= cell(x + far); p++) for (let q = cell(y - far); q <= cell(y + far); q++) for (let r = cell(z - far); r <= cell(z + far); r++) for (const j of grid[key(p, q, r)]) { if (j === but) continue; const b = j * 3, dx = x - at[b], dy = y - at[b + 1], dz = z - at[b + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < far && d > 1e-5) back(j, dx, dy, dz, d); }
}
export function rouse(most) { const some = Math.ceil(cream.n / most / 2) || 1; for (let i = Math.floor(Math.random() * some); i < cream.n && moving.length < most; i += some) if (loose[i]) wake(i); }          // sets loose ice cream going, but no more than most of it
export function settle(i, place) { at.set(place, i * 3); shift(i); changed(i); }
export function release(i) { if (!loose[i] && over(i)) { wake(i); loosen(i); } }          // drips off, if it has come over the edge
export const busy = () => moving.length > 0;
export const inAir = () => { let n = 0; for (const i of moving) if (!touched[i]) n++; return n; };
export function step(dt, shifted, held = -1) {
  if (!moving.length && !fingers.size) return 0; spare = Math.min(spare + dt, .05); let stirred = 0; const first = fingers.size ? new Map([...fingers].map(([id, f]) => [id, f.moved])) : null, n = Math.floor(spare / SLICE);
  if (first) for (const f of fingers.values()) f.moved = f.moved.map(v => n ? v / n : v); if (n) findPairs(); for (; spare >= SLICE; spare -= SLICE) stirred += slice(SLICE, shifted, held);
  if (first) for (const [id, f] of fingers) f.moved = n ? [0, 0, 0] : first.get(id); return stirred;
}
