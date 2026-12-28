// Froth and bubbles. Liquid that is stopped hard next to air whips some of it in.
import {GRAVITY, MAX_BUBBLES, clamp} from '../config.js';
import {settings} from '../state.js';
import {px, py, vx, vy, oldVx, oldVy, foam, count, W, H, R, ny, solid, type, full, flowX, flowY} from './fluid.js';

export const bubbles = [];
// r: radius, life: seconds left, age: seconds since it appeared
export function addBubble(x, y, vx, vy, r, life) {
  if (bubbles.length < MAX_BUBBLES) bubbles.push({x, y, vx, vy, r, life, age: 0});
}

const airNear = c => {
  for (const d of [1, -1, ny, -ny]) for (const m of [1, 2]) {
    const q = c + d * m; if (q < 0 || q >= type.length || solid[q]) break;
    if (!type[q]) return true;
  }
  return false;
};
// Runs after every step of the liquid. g: the pull on it.
export function aerate(dt, g) {
  const fade = Math.exp(-dt / .9), lim = 2.2 * Math.max(g, GRAVITY * R * .6) * dt;
  for (let k = 0; k < count; k++) {
    foam[k] *= fade;
    const hit = Math.hypot(vx[k] - oldVx[k], vy[k] - oldVy[k]) - lim;
    if (hit <= 0 || oldVx[k] * oldVx[k] + oldVy[k] * oldVy[k] < 3600 * R * R) continue;
    if (!airNear((px[k] | 0) * ny + (py[k] | 0))) continue;
    const e = Math.min(1, hit / (60 * R)) * settings.froth;
    foam[k] = Math.min(1, foam[k] + e * .9);
    if (Math.random() < e * .5 / (R * R)) {
      const z = Math.random();
      addBubble((px[k] - 1) / R + 1, (py[k] - 1) / R + 1, oldVx[k] * .7 / R, oldVy[k] * .7 / R, .2 + .75 * z * z * z + .12 * z, .8 + Math.random() * 2.6);
    }
  }
}

// Bubbles float up, sit on the surface for a while, and pop
export function moveBubbles(dt, gx, gy) {
  const m = Math.hypot(gx, gy), ux = m ? -gx / m : 0, uy = m ? -gy / m : 0, pull = Math.sqrt(m / GRAVITY);
  for (let i = 0; i < bubbles.length; i++) for (let j = i + 1; j < bubbles.length; j++) { // froth packs, it does not overlap
    const a = bubbles[i], b = bubbles[j], dx = b.x - a.x, need = (a.r + b.r) * .85;
    if (dx > need || dx < -need) continue;
    const dy = b.y - a.y, d2 = dx * dx + dy * dy;
    if (d2 >= need * need || d2 < 1e-6) continue;
    const d = Math.sqrt(d2), s = (need - d) / d * .25;
    a.x -= dx * s; a.y -= dy * s; b.x += dx * s; b.y += dy * s;
  }
  for (let k = bubbles.length; k--;) {
    const o = bubbles[k], d = full(o.x, o.y), inside = clamp((d - .35) / .5, 0, 1);
    const rise = (inside - .45) * (18 + 42 * o.r) * pull;   // floats up, sits on the surface
    const tx = flowX(o.x, o.y) + ux * rise, ty = flowY(o.x, o.y) + uy * rise, f = d > .15 ? 1 - Math.exp(-dt * 14) : 0;
    o.vx += (tx - o.vx) * f + (d > .15 ? 0 : gx * dt); o.vy += (ty - o.vy) * f + (d > .15 ? 0 : gy * dt);
    o.x = clamp(o.x + o.vx * dt, 1 + o.r * .8, W + 1 - o.r * .8); o.y = clamp(o.y + o.vy * dt, 1 + o.r * .8, H + 1 - o.r * .8);
    o.age += dt; o.life -= dt * (d < .15 ? 14 : d < .85 ? 1 : .35);
    if (o.life <= 0) { bubbles[k] = bubbles[bubbles.length - 1]; bubbles.pop(); }
  }
}
