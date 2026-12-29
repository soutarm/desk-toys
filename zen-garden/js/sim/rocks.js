// The rocks: their shapes, where they lie, and what they do to the sand when they move
import {MAX_ROCKS, between, clamp, crumb} from '../config.js';
import {W, H, K, nx, ny, height, stone, touched} from './sand.js';

const SIZES = [9.4, 5.6, 7.4, 4.4, 8, 5, 6.4];             // the first few make a pleasing group by themselves
const CORNER = 20;                                         // corners are left open where there is somewhere better
const APART = 13, EDGE = .75;                              // room for the rings between rocks, and how near the edge one can lie, in its own radii

export const rocks = [];                                   // {x, y, r, spin, seed, tone, held}
export const change = {count: 0};                          // goes up whenever a rock is put down, lifted or taken away

// The outline is a circle pushed gently in and out. rock.frag has a copy of these two.
export const rim = (rock, angle) => {
  const a = angle - rock.spin;
  return rock.r * (1 + .15 * Math.cos(2 * a + rock.seed) + .07 * Math.cos(3 * a + rock.seed * 2.3) + .03 * Math.cos(5 * a + rock.seed * 4.1));
};
export const crown = (rock, out) => out >= 1 ? 0 : rock.r * .9 * Math.pow(1 - Math.pow(out, 2.4), .55);
export const outward = (rock, x, y) => Math.hypot(x - rock.x, y - rock.y) / rim(rock, Math.atan2(y - rock.y, x - rock.x));      // 0 in the middle, 1 on the outline

function nearby(rock, room, use) {                         // every cell within room outlines of the middle
  const reach = rock.r * 1.25 * room, x0 = Math.max(0, Math.floor((rock.x - reach) * K)), x1 = Math.min(nx - 1, Math.ceil((rock.x + reach) * K));
  const y0 = Math.max(0, Math.floor((rock.y - reach) * K)), y1 = Math.min(ny - 1, Math.ceil((rock.y + reach) * K));
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const out = outward(rock, (i + .5) / K, (j + .5) / K); if (out < room) use(i + j * nx, out); }
  touched(x0, y0, x1, y1);
}

function mark() {                                          // which cells are rock
  stone.fill(0);
  for (const rock of rocks) if (!rock.held) nearby(rock, 1, (n, out) => { stone[n] = Math.max(stone[n], crown(rock, out)); });
  change.count++;
}
function leaveDent(rock) {
  nearby(rock, 1.5, (n, out) => { height[n] = out < 1 ? -.85 * (1 - out * out * .8) + (crumb() - .5) * .5 : height[n] * .5 + .5 * (1.5 - out) * (.5 + crumb()); });
}
function pressIn(rock) {                                   // sand is squeezed up round it
  nearby(rock, 1.45, (n, out) => { if (out < 1) height[n] = 0; else { const t = (1.45 - out) / .45; height[n] = height[n] * (1 - t * .6) + t * .55 * (.55 + .9 * crumb()); } });
}

// Moves a point out of any rock, leaving room to spare
export function keepOff(x, y, room, except) {
  for (const rock of rocks) {
    if (rock.held || rock === except) continue;
    const dx = x - rock.x, dy = y - rock.y, d = Math.hypot(dx, dy), need = rim(rock, Math.atan2(dy, dx)) + room;
    if (d < need) { const a = d > 1e-6 ? need / d : 0; x = rock.x + (a ? dx * a : need); y = rock.y + dy * a; }
  }
  return [x, y];
}
export const onRock = (x, y, room = 0) => rocks.find(rock => !rock.held && Math.hypot(x - rock.x, y - rock.y) < rim(rock, Math.atan2(y - rock.y, x - rock.x)) + room);

function tidy(rock) {                                      // inside the garden and off the other rocks, moved as little as it can be
  const low = rock.r * EDGE, fitX = x => clamp(x, low, W - low), fitY = y => clamp(y, low, H - low), others = rocks.filter(other => other !== rock && !other.held);
  const free = (x, y) => others.every(other => Math.hypot(x - other.x, y - other.y) >= (rock.r + other.r) * 1.15 + 1);
  const x = fitX(rock.x), y = fitY(rock.y), start = Math.random() * 6.28;
  rock.x = x; rock.y = y;
  for (let away = 0; away < W + H; away += 1.5) for (let i = 0; i < (away ? 24 : 1); i++) {      // looks further and further out until there is room
    const a = start + i * Math.PI / 12, nx = x + Math.cos(a) * away, ny = y + Math.sin(a) * away;
    if (nx === fitX(nx) && ny === fitY(ny) && free(nx, ny)) { rock.x = nx; rock.y = ny; return; }
  }
}

export function pickUp(rock) { rock.held = true; leaveDent(rock); mark(); }
export function carry(rock, x, y) { rock.x = clamp(x, rock.r * EDGE, W - rock.r * EDGE); rock.y = clamp(y, rock.r * EDGE, H - rock.r * EDGE); }
export function putDown(rock) { rock.held = false; tidy(rock); pressIn(rock); mark(); }

function findRoom(r) {                                     // the roomiest of many places, but not the very middle of the garden
  let best, most = -Infinity;
  for (let i = 0; i < 60; i++) {
    const x = between(r * 1.5 + 3, W - r * 1.5 - 3), y = between(r * 1.5 + 3, H - r * 1.5 - 3);
    let room = Math.min(40, Math.min(x, W - x, y, H - y) * 2.2 - r) + 8 * Math.min(1, Math.hypot(x / W - .5, y / H - .5) * 4);
    for (const rock of rocks) room = Math.min(room, Math.hypot(x - rock.x, y - rock.y) - rock.r - r - APART);
    if (Math.min(x, W - x) < CORNER && Math.min(y, H - y) < CORNER * 1.6) room -= 25;
    room += between(0, 10);
    if (room > most) { most = room; best = [x, y]; }
  }
  return best;
}
export function setCount(count) {
  count = clamp(count, 0, MAX_ROCKS);
  while (rocks.length > count) leaveDent(rocks.pop());
  while (rocks.length < count) {
    const r = SIZES[rocks.length], [x, y] = findRoom(r), rock = {x, y, r, spin: 0, seed: between(0, 6.28), tone: Math.random(), held: false};
    rocks.push(rock); tidy(rock); pressIn(rock);
  }
  mark();
}

// Where the rocks lie, for remembering. Long side first, so it can be put back whichever way the phone is held.
export const describe = () => rocks.map(({x, y, spin, seed, tone}) => (W > H ? [x / W, 1 - y / H, spin + Math.PI / 2] : [y / H, x / W, spin]).concat(seed, tone).map(n => +n.toFixed(3)));
export function layOut(places) {
  rocks.length = 0;
  for (const [long, short, spin, seed, tone] of places.slice(0, MAX_ROCKS)) {
    const rock = {x: W > H ? long * W : short * W, y: W > H ? (1 - short) * H : long * H, r: SIZES[rocks.length], spin: W > H ? spin - Math.PI / 2 : spin, seed, tone, held: false};
    rocks.push(rock); tidy(rock); pressIn(rock);
  }
  mark();
}
export function follow(moved, quarter) {                   // after the sand has been reshaped
  for (const rock of rocks) {
    const [x, y] = moved(rock.x, rock.y); rock.x = x; rock.y = y; rock.held = false;
    rock.spin += quarter * Math.PI / 2;
    tidy(rock); if (Math.hypot(rock.x - x, rock.y - y) > .5) pressIn(rock);
  }
  mark();
}
