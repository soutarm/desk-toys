// The boat: a rigid body, held up by the liquid found at points spread over its hull
import {BOAT_SCALE, GRAVITY, clamp, unwind} from '../config.js';
import {state} from '../state.js';
import {px, py, vx, vy, count, W, H, R, wet, flowX, flowY} from '../sim/fluid.js';
import {addBubble} from '../sim/bubbles.js';
import {BOATS} from './catalogue.js';

const INERTIA = 24 * BOAT_SCALE * BOAT_SCALE;

// Catalogue sizes, brought down to the size boats appear, with the points where each hull feels the liquid
export const SHAPES = BOATS.map(({len, low, deck, knobs}) => {
  const s = BOAT_SCALE, hull = [];
  for (const x of [-1, -.5, 0, .5, 1]) for (const y of [.15, .55, .92]) hull.push([x * len * s, (low + (deck - low) * y) * s]);
  return {len: len * s, low: low * s, deck: deck * s, hull, knobs: knobs.map(([x, y]) => [x * s, y * s])};
});

// kind: a position in BOATS, or -1 for no boat. Swapping boats gives the new one a little hop.
export function chooseBoat(kind) {
  if (kind < 0) { state.boat = null; return; }
  state.boatKind = kind;
  const {boat, roll} = state, ux = -Math.sin(roll), uy = Math.cos(roll);
  if (boat) { boat.vx += ux * 70; boat.vy += uy * 70; }
  else state.boat = {x: 1 + W * (.5 + ux * .3), y: 1 + H * (.5 + uy * .3), a: roll + .12, vx: 0, vy: 0, w: 0};
}

export function sail(dt, gx, gy) {
  const {boat: o, fingers, tilting, calm, roll} = state, {hull, knobs, len, low, deck} = SHAPES[state.boatKind], {lift} = BOATS[state.boatKind];
  const n = 3, h = dt / n;
  const holding = fingers.filter(finger => finger.onBoat), middle = axis => holding.reduce((sum, finger) => sum + finger[axis], 0) / holding.length;       // two people holding it pull it to the middle
  let c = 1, s = 0;
  o.help = holding.length || tilting && calm < .5 ? 4 : Math.max(0, (o.help || 0) - dt);
  for (let it = 0; it < n; it++) {
    c = Math.cos(o.a); s = Math.sin(o.a);
    let fx = gx, fy = gy, tq = 0, sub = 0;
    for (const [lx, ly] of hull) {
      const rx = lx * c - ly * s, ry = lx * s + ly * c, x = o.x + rx, y = o.y + ry, d = wet(x, y);
      if (!d) continue;
      sub += d / hull.length;
      const k = d * 6 / hull.length, b = d * lift / hull.length;
      const px_ = k * (flowX(x, y) - (o.vx - o.w * ry)) - gx * b, py_ = k * (flowY(x, y) - (o.vy + o.w * rx)) - gy * b;
      fx += px_; fy += py_; tq += rx * py_ - ry * px_;
    }
    const m = Math.hypot(gx, gy);
    if (m > GRAVITY * .02) {
      // A capsized boat stays over until it gets a hand: a press on it, or a real tilt of the phone.
      const lean = unwind(Math.atan2(gx, -gy) - o.a), over = Math.abs(lean) > 1.3;
      o.over = over ? (o.over || 0) + h : 0;
      if (!tilting && o.over > 3) o.help = 4;       // left alone to rock, it sorts itself out after a while
      if (over && o.help > 0) tq = tq * .08 + Math.sign(lean) * 4200 * Math.max(sub, .5) * BOAT_SCALE * BOAT_SCALE;
      else if (!over && tilting) tq += Math.sin(lean) * 1500 * sub * BOAT_SCALE * BOAT_SCALE;
      else if (!over) tq = tq * .4 + INERTIA * (lean * 60 - o.w * 7);          // rocking by itself: steady enough to ride the wave
      const ax = -gy / m, ay = gx / m, off = ((W / 2 + 1 - o.x) * ax + (H / 2 + 1 - o.y) * ay) * 1.1 * sub;
      fx += ax * off; fy += ay * off;                                                            // drifts back off the glass
    }
    if (holding.length) { fx = (middle('x') - o.x) * 160 - o.vx * 20; fy = (middle('y') - o.y) * 160 - o.vy * 20; }
    o.vx = clamp(o.vx + fx * h, -300, 300); o.vy = clamp(o.vy + fy * h, -300, 300);
    o.w = clamp((o.w + tq / INERTIA * h) * (1 - 1.2 * h), -9, 9);
    o.x += o.vx * h; o.y += o.vy * h; o.a += o.w * h;
    for (const [lx, ly] of knobs) {
      const rx = lx * c - ly * s, ry = lx * s + ly * c, x = o.x + rx, y = o.y + ry;
      for (const [nx_, ny_, deep] of [[1, 0, 1 - x], [-1, 0, x - W - 1], [0, 1, 1 - y], [0, -1, y - H - 1]]) {
        if (deep <= 0) continue;
        o.x += nx_ * deep * .6; o.y += ny_ * deep * .6;
        const vn = (o.vx - o.w * ry) * nx_ + (o.vy + o.w * rx) * ny_, rn = rx * ny_ - ry * nx_;
        if (vn < -25) o.knock = Math.max(o.knock || 0, -vn);       // for the sound of it
        if (vn < 0) { const j = -1.3 * vn / (1 + rn * rn / INERTIA); o.vx += nx_ * j; o.vy += ny_ * j; o.w += rn * j / INERTIA; }
      }
    }
  }
  // dunked: trapped air dribbles out until the boat is back at the surface
  const ux = -Math.sin(roll), uy = Math.cos(roll), top = deck + 1.5;
  o.under = wet(o.x, o.y) > .6 && wet(o.x + ux * top, o.y + uy * top) > .6 && wet(o.x + ux * top * 2, o.y + uy * top * 2) > .5;
  if (o.under && Math.random() < dt * 16) {
    const [lx, ly] = hull[Math.random() * hull.length | 0];
    addBubble(o.x + lx * c - ly * s, o.y + lx * s + ly * c, o.vx * .4, o.vy * .4, .45 + Math.random() * .65, 1.8 + Math.random());
  }
  for (let k = 0; k < count; k++) {           // the hull shoves the liquid it meets
    const dx = (px[k] - 1) / R + 1 - o.x, dy = (py[k] - 1) / R + 1 - o.y; if (dx * dx + dy * dy > 64) continue;
    const lx = dx * c + dy * s, ly = -dx * s + dy * c; if (ly < low - .3 || ly > deck + .2 || Math.abs(lx) > len + .5) continue;
    vx[k] += ((o.vx - o.w * dy) * R - vx[k]) * .16; vy[k] += ((o.vy + o.w * dx) * R - vy[k]) * .16;
  }
}
