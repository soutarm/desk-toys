// The ice cream on one cone: a rope that is laid down in a coil as the cone turns. It fills the top of the cone first, then winds upwards and inwards to a point.
// The rope is kept as rings of corners, ready to be drawn. Each corner has a place, a normal and how much of each of the three colours it is.
import {clamp, mix, smooth} from '../config.js';

export const AROUND = 20, MOST = 460, EACH = 9;      // AROUND: corners in a ring. MOST: rings. EACH: numbers for a corner.
export const WIDE = .31, TALL = .92;                 // the coil: how far out it starts, and how high it can go above the edge of the cone
export const THICK = .135;
const GAP = .034, PITCH = .185, FILL = 1.35, SQUASH = .86, RIDGES = 5, DEEP = .12, TAU = 2 * Math.PI;      // GAP: between rings. PITCH: how much higher each time round. FILL: how much rope fills the cone.

export const fresh = () => ({corners: new Float32Array(MOST * AROUND * EACH), rings: 0, marks: [], turn: 0, made: 0, owed: 0, angle: 0, out: 0, high: -.1, thick: 0, laying: false, ends: 0, from: 0, full: false});
// What the coil is as wide as at this height
const widthAt = (swirl, high) => swirl.made < FILL ? WIDE * Math.sqrt(swirl.made / FILL) : WIDE * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, high) / TALL, 1.3)), .9);

// How much of each colour is at a place round the rope, where a place is 0 to 1. Together they make stripes.
export function stripes(shares, place) {
  const total = shares[0] + shares[1] + shares[2] || 1, edge = .05; let from = 0;
  return shares.map(share => {
    const wide = share / total, middle = from + wide / 2; from += wide; if (wide > .999) return 1; if (wide < .001) return 0;
    let away = Math.abs(place - middle); away = Math.min(away, 1 - away); return 1 - smooth(wide / 2 - edge, wide / 2 + edge, away);
  });
}
// One ring. right and up: the two directions across the rope. turn: the ridges wind round it slowly.
export function ring(corners, k, place, right, up, thick, turn, shares, flat = 1) {
  for (let j = 0; j < AROUND; j++) {
    const a = j / AROUND * TAU, wave = 1 + DEEP * Math.cos(a * RIDGES), lean = DEEP * RIDGES * Math.sin(a * RIDGES) / wave, c = Math.cos(a + turn), s = Math.sin(a + turn), at = (k * AROUND + j) * EACH;
    const x = c * wave * thick, y = s * wave * thick * flat, nx = c - lean * s, ny = (s + lean * c) / flat, colours = stripes(shares, j / AROUND);
    for (let i = 0; i < 3; i++) { corners[at + i] = place[i] + right[i] * x + up[i] * y; corners[at + 3 + i] = right[i] * nx + up[i] * ny; corners[at + 6 + i] = colours[i]; }
  }
}
function put(swirl, k, shares, thick = swirl.thick) {
  const {angle, out, high, made, rise = 0} = swirl; swirl.marks[k] = [angle, out, high, thick, made, rise, ...shares]; draw(swirl.corners, k, swirl.marks[k]);
}
function draw(corners, k, [angle, out, high, thick, made, rise, ...shares]) {
  const c = Math.cos(angle), s = Math.sin(angle), flat = Math.hypot(1, rise);
  ring(corners, k, [c * out, high, s * out], [c, 0, s], [s * rise / flat, 1 / flat, -c * rise / flat], thick, made * 1.6, shares, SQUASH);       // up leans back as the rope climbs
}
export function begin(swirl, angle) {                // angle: the side of the cone that is under the nozzle
  if (swirl.laying) return; swirl.laying = true; swirl.ends = 0; swirl.angle = angle; swirl.thick = 0; swirl.owed = GAP; swirl.from = swirl.made;
  if (swirl.rings) { swirl.high = Math.max(swirl.high - .13, -.1); swirl.out = Math.min(swirl.out, .04); }          // it starts again a little way into the last point
}
// Lays down some rope. left: how much is still to come if it has been cut off, or nothing if it is still pouring. Returns how far round it went.
export function lay(swirl, long, shares, left = Infinity) {
  let round = 0; swirl.last = shares;
  while (long > 1e-6 && swirl.rings < MOST - 3) {
    const d = Math.min(long, GAP / 2); long -= d; swirl.made += d; swirl.owed += d;
    if (left < Infinity) {                                                                                         // the end of it: in to the middle, thinner and up to a point
      if (!swirl.ends) { swirl.ends = Math.max(left, .05); swirl.cut = swirl.out; swirl.cutThick = swirl.thick; } left -= d; const t = clamp(1 - left / swirl.ends, 0, 1);
      swirl.out = swirl.cut * Math.pow(1 - t, 1.1); swirl.thick = Math.max(.004, swirl.cutThick * Math.pow(1 - t, .62)); swirl.rise = mix(.25, 2.2, t * t); swirl.high += d * mix(.22, .78, t);
    } else {
      const to = widthAt(swirl, swirl.high); swirl.ends = 0; swirl.out += clamp(to - swirl.out, -d * .5, d * .75); swirl.thick = THICK * smooth(-.02, .16, swirl.made - swirl.from);
      const turned = d / Math.max(swirl.out, .1) / TAU; swirl.rise = 0; swirl.high += swirl.made < FILL ? d * .07 : turned * PITCH; if (swirl.high >= TALL) swirl.full = true;
    }
    const turned = d / Math.max(swirl.out, .1); swirl.angle += turned; round += turned;
    if (swirl.owed >= GAP) { swirl.owed -= GAP; put(swirl, swirl.rings++, shares); }
  }
  if (swirl.rings >= MOST - 3) swirl.full = true;
  put(swirl, swirl.rings, shares); put(swirl, swirl.rings + 1, shares, .001);                                         // closes the end that is still growing
  return round;
}
// A swirl as a few numbers for each ring, and back again
export const pack = ({rings, marks, made, out, high, full, turn}) => rings ? {made, out, high, full, turn, marks: marks.slice(0, rings).map(mark => mark.map(v => Math.round(v * 1000) / 1000))} : null;
export function unpack(kept) {
  const swirl = fresh(); if (!kept) return swirl;
  const {made, out, high, full, turn, marks} = kept; if (marks.length > MOST || ![made, out, high, turn, ...marks.flat()].every(Number.isFinite) || marks.some(mark => mark.length !== 9)) throw Error('Not a swirl');
  marks.forEach((mark, k) => draw(swirl.corners, k, mark)); return Object.assign(swirl, {made, out, high, full: !!full, turn, marks, rings: marks.length, last: marks.at(-1).slice(6)});
}
export function finish(swirl) { swirl.laying = false; swirl.ends = 0; swirl.thick = .004; if (swirl.rings < MOST - 2) put(swirl, swirl.rings++, swirl.last, .001); }          // closes the point
