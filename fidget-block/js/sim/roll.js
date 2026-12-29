// Magnetic balls in a round tray. Drag one: the others cling to it, and come away with a snap if it is pulled hard enough.
import {clamp} from '../config.js';
import {note} from './events.js';
import {LEVEL, rolled} from './rolling.js';

export const RADIUS = .165, TRAY = .76;             // TRAY: the inside of the rim
export const balls = [[0, 0], [.33, 0], [.165, .286], [-.42, -.33], [-.3, .42]].map(([x, y]) => ({x, y, vx: 0, vy: 0, turn: LEVEL}));
const PULL = .62, FAR = 1.1, GRIP = 5.5, SLICE = 1 / 480, HAND = 190, STRONGEST = 26;     // PULL: strength of the magnets. FAR: how far they reach. GRIP: how the tray slows them.
const touching = new Set();
const held = new Map();                             // for each finger, the ball it has and where it is pulling it
let calm = 0;             // calm: seconds since anything really moved

export function press(x, y, id = 0) {
  let best = RADIUS + .11, ball = null; const taken = [...held.values()].map(finger => finger.ball);
  for (const b of balls) { const d = Math.hypot(x - b.x, y - b.y); if (d < best && !taken.includes(b)) { best = d; ball = b; } }
  if (ball) { calm = 0; held.set(id, {ball, x: 0, y: 0}); move(x, y, true, 0, id); }
  return !!ball || Math.hypot(x, y) < TRAY;             // a press inside the tray never turns the block
}
export function move(x, y, first, dt, id = 0) { const finger = held.get(id); if (!finger) return; const d = Math.max(1, Math.hypot(x, y) / (TRAY - RADIUS)); finger.x = x / d; finger.y = y / d; }
export function release(id = 0) { held.delete(id); }

function slice(t) {
  for (const b of balls) { b.ax = -b.vx * GRIP; b.ay = -b.vy * GRIP; }
  for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
    const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4; if (d > FAR) continue;
    const gap = Math.max(d - RADIUS * 2, 0), force = PULL / (gap + .19) ** 2 * (1 - d / FAR); a.ax += dx / d * force; a.ay += dy / d * force; b.ax -= dx / d * force; b.ay -= dy / d * force;
  }
  for (const {ball: b, x, y} of held.values()) { const dx = (x - b.x) * HAND - b.vx * 18, dy = (y - b.y) * HAND - b.vy * 18, k = Math.min(1, STRONGEST * 3 / (Math.hypot(dx, dy) || 1)); b.ax += dx * k; b.ay += dy * k; }
  for (const b of balls) { b.vx += b.ax * t; b.vy += b.ay * t; b.x += b.vx * t; b.y += b.vy * t; }
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
      const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4, over = RADIUS * 2 - d, key = i * 9 + j;
      if (over < -.035 && touching.delete(key)) note('part', .5, a.x);
      if (over < 0) continue;
      const nx = dx / d, ny = dy / d, meet = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (!touching.has(key)) { touching.add(key); if (meet > .15) note('steel', clamp(meet / 3, .15, 1), a.x); }
      if (meet > 0) { const give = meet * (meet > .6 ? .62 : .5); a.vx -= give * nx; a.vy -= give * ny; b.vx += give * nx; b.vy += give * ny; }
      a.x -= nx * over / 2; a.y -= ny * over / 2; b.x += nx * over / 2; b.y += ny * over / 2;
    }
    for (const b of balls) {
      const d = Math.hypot(b.x, b.y), over = d - (TRAY - RADIUS); if (over <= 0) continue;
      const nx = b.x / d, ny = b.y / d, out = b.vx * nx + b.vy * ny; b.x -= nx * over; b.y -= ny * over;
      if (out > 0) { if (out > .5) note('rim', clamp(out / 4, .1, 1), b.x); b.vx -= nx * out * 1.3; b.vy -= ny * out * 1.3; }
    }
  }
}
export function step(dt) {
  if (calm > .4) return false;                       // settled, until one is touched
  const was = balls.map(b => [b.x, b.y]), n = Math.max(1, Math.round(dt / SLICE));
  for (let i = 0; i < n; i++) slice(dt / n);
  let most = 0;
  balls.forEach((b, i) => { const dx = b.x - was[i][0], dy = b.y - was[i][1]; b.turn = rolled(b.turn, dx, dy, RADIUS); most = Math.max(most, Math.hypot(dx, dy)); });
  calm = held.size || most > .0008 ? 0 : calm + dt;
  return true;
}
