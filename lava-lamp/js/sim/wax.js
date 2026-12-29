// The wax: a few hundred soft bits that push apart when squeezed, pull together at the surface, carry heat, and float when hot.
// Works in its own units with y up. Knows nothing about pixels, drawing or menus.
import {GLASS_AREA, SPACING, MAX_WAX, clamp, mix, smooth} from '../config.js';
import {HOT, blobOf, blobs, gather, measure, meet, setWait, shatter, tendBlobs} from './blobs.js';
import {flow, jolt, shakeUp, moveCurrents, currentAt, joltAt} from './currents.js';

const REACH = 4.8;                // how far apart two bits still feel each other
const STIFF = 260, NEAR = 330;    // resistance to squeezing, and to two bits sitting in one place
const CLING = 95;                 // pulls bits together, so blobs go round and necks pinch off
const LOOSE = .22;                // how well two different blobs cling to each other, next to one blob to itself
const THICK = 5;                  // how much wax drags the wax beside it along
const DRAG = 1.5;                 // how much the liquid holds wax back
const LIFT = 40;                  // pull upwards on the hottest wax, and downwards on the coldest
const LEAN = 22;                  // drift to the low side when tilted
const ASIDE = 14;                 // push sideways when one blob has to pass another
const FLOATS = .5;                // the warmth at which wax neither rises nor sinks
const TOP_SPEED = 90;
const SKIN = 2;                   // the bits stop this far from the glass, so the wax is drawn just touching it
const MAX_PAIRS = MAX_WAX * 24;

export const px = new Float32Array(MAX_WAX), py = new Float32Array(MAX_WAX), vx = new Float32Array(MAX_WAX), vy = new Float32Array(MAX_WAX);
export const heat = new Float32Array(MAX_WAX);          // 0 cold to 1 hot
export let count = 0, W = 0, H = 0;

const density = new Float32Array(MAX_WAX), close = new Float32Array(MAX_WAX);
const nextX = new Float32Array(MAX_WAX), nextY = new Float32Array(MAX_WAX), nextHeat = new Float32Array(MAX_WAX);
const pairA = new Uint16Array(MAX_PAIRS), pairB = new Uint16Array(MAX_PAIRS), pairW = new Float32Array(MAX_PAIRS), pairX = new Float32Array(MAX_PAIRS), pairY = new Float32Array(MAX_PAIRS);
const flowX = new Float32Array(MAX_WAX), flowY = new Float32Array(MAX_WAX);      // the liquid's own movement at each bit
const link = new Int32Array(MAX_WAX);
let cells = new Int32Array(0), across = 0, pairs = 0, tick = 0;

// The pull between two bits by how near they are, w: strongest a little further apart than they rest
const grab = w => w * (1 - w) * (1 - w) * 6.75;

// The density at which wax packed at SPACING is at rest
const REST = (() => {
  let sum = 0, tight = 0, pull = 0, push = 0, cling = 0;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
    const q = Math.hypot(i + j / 2, j * .866) * SPACING / REACH;
    if (!q || q >= 1) continue;
    sum += (1 - q) ** 2; tight += (1 - q) ** 3; pull += q * (1 - q); push += q * (1 - q) ** 2; cling += q * grab(1 - q);
  }
  return sum + (NEAR * tight * push - CLING * cling) / (STIFF * pull);
})();

// Bits of wax for a share of the glass
export const bitsFor = amount => Math.min(MAX_WAX, Math.round(amount * room / (SPACING * SPACING * .866)));

// The bottle: how far the glass is from the middle at a height. Read from a list of half widths at even steps up the lamp.
let sides = new Float32Array([1, 1]), room = GLASS_AREA;
export function sideAt(y) {
  const at = clamp(y / H, 0, 1) * (sides.length - 1), i = Math.min(at | 0, sides.length - 2);
  return mix(sides[i], sides[i + 1], at - i);
}
// bottle: {width, height, sides} in any unit, as only its proportions matter
function setSize(bottle, size) {
  const area = bottle.sides.reduce((sum, half) => sum + half * 2, 0) / bottle.sides.length * bottle.height;
  const unit = Math.sqrt(GLASS_AREA / area) / size;         // bigger blobs come from a smaller world, seen closer
  W = bottle.width * unit; H = bottle.height * unit; room = GLASS_AREA / (size * size);
  sides = Float32Array.from(bottle.sides, half => half * unit);
}
const add = (x, y, warmth, blob = 0) => {
  if (count >= MAX_WAX) return;
  px[count] = x; py[count] = y; vx[count] = vy[count] = 0; blobOf[count] = blob; heat[count++] = warmth;
};

// A lamp that has been on for a while: a pool at the bottom, and blobs on their way up and down.
const START = [[.68, .4, 1, .84], [.2, .62, .8, .78], [.6, .82, .9, .46], [.2, .25, .5, .34]];       // where, how big, how warm
export function fillLamp(bottle, amount, size) {
  setSize(bottle, size); count = 0;
  const wanted = bitsFor(amount), row = SPACING * .866;
  const share = Math.min(wanted * .45, 60 * START.length) / START.reduce((sum, p) => sum + p[2] ** 2, 0);
  START.forEach(([x, y, r, warmth], blob) => {
    r *= Math.sqrt(share * SPACING * row / Math.PI);
    const cx = W / 2 + (x - .5) * 2 * Math.max(0, sideAt(y * H) - r - SKIN);
    for (let j = -20; j <= 20; j++) for (let i = -20; i <= 20; i++) {
      const a = (i + (j & 1) / 2) * SPACING, b = j * row;
      if (a * a + b * b / 1.3 < r * r && count < wanted) add(cx + a, clamp(y * H + b, SKIN, H - SKIN), warmth, blob + 1);
    }
  });
  for (let j = 0; count < wanted && j < 200; j++) {
    const y = SKIN + j * row, half = sideAt(y) - SKIN;
    for (let x = W / 2 - half + (j & 1) * SPACING / 2; x < W / 2 + half && count < wanted; x += SPACING) add(x, y, .3);
  }
  measure(px, py, heat, count); setWait(1);
  for (const b of blobs) { b.warming = false; b.age = 0; }
  const id = gather(W * .3, 0, 90, px, py, count);          // and the next one nearly ready to go
  for (let k = 0; k < count; k++) if (id && blobOf[k] === id) heat[k] = .7;
}

// The blob size was changed: the same wax in the same bottle, seen from nearer or further away
export function resize(bottle, size) {
  const oldW = W, oldH = H;
  setSize(bottle, size); measure(px, py, heat, count);
  const across = W / oldW, up = H / oldH;
  for (let k = 0; k < count; k++) {
    const blob = blobOf[k], {x, y} = blobs[blob];           // blobs move whole and keep their shape, the pool spreads out
    px[k] = clamp(blob ? x * across + px[k] - x : px[k] * across, SKIN, W - SKIN);
    py[k] = clamp(blob ? y * up + py[k] - y : py[k] / across, SKIN, H - SKIN);
  }
}

// Adds or takes away a little wax at a time until there is as much as asked for
export function setAmount(amount) {
  const wanted = bitsFor(amount);
  for (let i = 0; i < 6 && count < wanted; i++) {           // new wax wells up beside the lowest of a few bits
    let k = 0;
    for (let j = 0; j < 8; j++) { const n = Math.random() * count | 0; if (!j || py[n] < py[k]) k = n; }
    add(count ? clamp(px[k] + Math.random() - .5, SKIN, W - SKIN) : W / 2, count ? py[k] + Math.random() * .5 : SKIN, count ? heat[k] : .4, count ? blobOf[k] : 0);
  }
  for (let i = 0; i < 6 && count > wanted; i++) {
    const k = Math.random() * count | 0; count--;
    px[k] = px[count]; py[k] = py[count]; vx[k] = vx[count]; vy[k] = vy[count]; heat[k] = heat[count]; blobOf[k] = blobOf[count];
  }
}

function findPairs() {
  across = Math.ceil(W / REACH) + 1; const down = Math.ceil(H / REACH) + 1;
  if (cells.length < across * down) cells = new Int32Array(across * down);
  cells.fill(-1); pairs = 0;
  for (let k = 0; k < count; k++) {
    const cx = px[k] / REACH | 0, cy = py[k] / REACH | 0;
    for (let y = Math.max(0, cy - 1); y <= cy + 1 && y < down; y++) for (let x = Math.max(0, cx - 1); x <= cx + 1 && x < across; x++)
      for (let n = cells[y * across + x]; n >= 0; n = link[n]) {
        const dx = px[n] - px[k], dy = py[n] - py[k], d2 = dx * dx + dy * dy;
        if (d2 >= REACH * REACH || pairs >= MAX_PAIRS) continue;
        const d = Math.sqrt(d2) + 1e-5;
        pairA[pairs] = k; pairB[pairs] = n; pairW[pairs] = 1 - d / REACH; pairX[pairs] = dx / d; pairY[pairs++] = dy / d;
      }
    const cell = cy * across + cx; link[k] = cells[cell]; cells[cell] = k;
  }
}

// gx, gy: which way is down, in g. pace: how hot the bulb is, 1 is normal.
export function step(dt, gx, gy, pace) {
  const pull = Math.hypot(gx, gy), held = smooth(.12, .45, pull);             // lying flat on a desk, the base is still the bottom
  let dx = gx * held, dy = mix(-1, gy, held); const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const half = (Math.abs(dx) * W + Math.abs(dy) * H) / 2, floor = (Math.abs(dy) * W + Math.abs(dx) * H) / 2;
  const heightOf = (x, y) => half - (x - W / 2) * dx - (y - H / 2) * dy;
  const alongOf = (x, y) => (y - H / 2) * dx - (x - W / 2) * dy;
  const floorAt = t => { const a = (t * 2 - 1) * floor; const y = clamp(H / 2 + dy * half + dx * a, 0, H), side = sideAt(y); return [W / 2 + clamp(dx * half - dy * a, -side, side), y]; };
  const speed = pace * Math.sqrt(clamp(H * Math.abs(dy) + W * Math.abs(dx), 60, 170) / 110);
  measure(px, py, heat, count); tendBlobs(dt * pace, px, py, count, heightOf, floorAt, alongOf, clamp(floor / 38, 1, 2.2)); moveCurrents(dt); findPairs();

  density.fill(0, 0, count); close.fill(0, 0, count);
  for (let p = 0; p < pairs; p++) {
    const a = pairA[p], b = pairB[p], w = pairW[p], w2 = w * w;
    density[a] += w2; density[b] += w2; close[a] += w2 * w; close[b] += w2 * w;
  }
  nextX.set(vx); nextY.set(vy); nextHeat.set(heat);
  const grip = 1 - jolt * .97, drag = THICK * dt * mix(1, .2, jolt), share = Math.min(.05, dt * .5 * pace);
  for (let p = 0; p < pairs; p++) {
    const a = pairA[p], b = pairB[p], w = pairW[p], ux = pairX[p], uy = pairY[p];
    const press = Math.max(0, density[a] + density[b] - 2 * REST) * STIFF, same = blobOf[a] === blobOf[b];
    if (!same) meet(blobOf[a], blobOf[b]);
    const cling = CLING * 2 * grab(w) * grip * (same ? 1 : LOOSE);
    const f = dt * .5 * (cling - w * (press + NEAR * (close[a] + close[b]) * w));
    const cx = f * ux + drag * w * (vx[b] - vx[a]);
    const cy = f * uy + drag * w * (vy[b] - vy[a]);
    nextX[a] += cx; nextY[a] += cy; nextX[b] -= cx; nextY[b] -= cy;
    if (!same) continue;
    const warm = share * w * (heat[b] - heat[a]); nextHeat[a] += warm; nextHeat[b] -= warm;
  }
  const slow = Math.min(1, DRAG * dt); tick++;
  for (let k = 0; k < count; k++) {
    const x = px[k], y = py[k], h = heat[k], ox = x - W / 2, oy = y - H / 2;
    const height = .5 - (ox * dx + oy * dy) / (2 * half), blob = blobs[blobOf[k]];
    // the bulb warms the blob it is working on, everything else cools, fastest at the top
    let warmer = nextHeat[k] + (blob.heat - h) * Math.min(1, dt * .6);
    if (blob.warming) warmer += dt * pace * .24 * (HOT + .1 - h) * 2;
    else if (blobOf[k]) warmer -= dt * pace * (.012 + .22 * height * height) * (h - .1);
    else warmer += dt * pace * .3 * (.3 - h);
    nextHeat[k] = clamp(warmer, 0, 1);
    const lift = clamp((h - FLOATS) * 2.6, -1, 1) * LIFT * speed;
    if ((k + tick & 3) === 0) { currentAt(x, y, W, H); flowX[k] = flow.x * speed; flowY[k] = flow.y * speed; }      // slow to change, so in turns
    let ax = -dx * lift + clamp(gx, -1, 1) * Math.abs(dy) * LEAN - dy * blob.aside * ASIDE, ay = -dy * lift + dx * blob.aside * ASIDE, u = nextX[k] + (flowX[k] - vx[k]) * slow, v = nextY[k] + (flowY[k] - vy[k]) * slow;
    if (jolt) { joltAt(x, y); ax += flow.x * jolt * 260; ay += flow.y * jolt * 260; }
    // the glass nudges wax away before it touches the sides
    const gap = 7 - (sideAt(y) - Math.abs(ox)); if (gap > 0 && Math.abs(dy) > .7) ax -= Math.sign(ox) * gap * 1.6;
    u += ax * dt; v += ay * dt;
    const fast = Math.hypot(u, v); if (fast > TOP_SPEED) { u *= TOP_SPEED / fast; v *= TOP_SPEED / fast; }
    let qx = x + u * dt, qy = y + v * dt;
    if (qy < SKIN) { qy = SKIN; v = Math.max(0, v); } else if (qy > H - SKIN) { qy = H - SKIN; v = Math.min(0, v); }
    const way = qx < W / 2 ? -1 : 1, over = Math.abs(qx - W / 2) - sideAt(qy) + SKIN;
    if (over > 0) {                                          // slides along the glass, whichever way it leans there
      const lean = (sideAt(qy + 1) - sideAt(qy - 1)) / 2, part = 1 / (1 + lean * lean), out = u * way - v * lean;
      qx -= way * over * part; qy = clamp(qy + lean * over * part, SKIN, H - SKIN);
      if (out > 0) { u -= way * out * part; v += lean * out * part; }
      const inner = Math.max(0, sideAt(qy) - SKIN); qx = W / 2 + clamp(qx - W / 2, -inner, inner);
    }
    px[k] = qx; py[k] = qy; vx[k] = u; vy[k] = v; heat[k] = nextHeat[k];
  }
}

// A finger drags the wax near it along and warms it
export function touch(dt, x, y, sx, sy) {
  const R = 9, hold = Math.min(1, dt * 14);
  for (let k = 0; k < count; k++) {
    const d2 = ((px[k] - x) ** 2 + (py[k] - y) ** 2) / (R * R); if (d2 > 4) continue;
    const near = Math.exp(-d2 * 1.4), f = near * hold, moving = Math.min(1, Math.hypot(sx, sy) / 6);
    vx[k] += (sx - vx[k]) * f * moving; vy[k] += (sy - vy[k]) * f * moving;
    heat[k] = Math.min(1, heat[k] + near * dt * .55);
  }
}

// A shake breaks the wax up. strength: 0 to 1
export function shake(strength) {
  if (jolt < .3) shatter(px, py, heat, count);
  shakeUp(strength);
}
