// The fish. Each one wanders, keeps under the surface, gives the others room, and darts away from fingers.
import {clamp} from '../config.js';
import {state} from '../state.js';
import {W, H, wet, flowX, flowY} from '../sim/fluid.js';
import {addBubble} from '../sim/bubbles.js';
import {FISH} from './catalogue.js';

const SIZES = [.5, .1, .3, .6, 0, .4, .2];       // no two neighbours quite alike

// Shares the chosen kinds out among the fish in the tank
export function chooseFish(kinds) {
  state.fishKinds = kinds;
  state.fish.forEach((f, i) => { f.kind = kinds[i % kinds.length]; f.len = f.base * FISH[f.kind].size; });
}

// Adds or removes fish until there are n
export function countFish(n) {
  const {fish, roll} = state, ux = -Math.sin(roll), uy = Math.cos(roll);
  fish.length = Math.min(fish.length, n);
  while (fish.length < n) {
    const a = Math.random() - .5, d = -.42 + Math.random() * .2;
    fish.push({
      x: 1 + W * (.5 + ux * d + uy * a * .7), y: 1 + H * (.5 + uy * d - ux * a * .7), vx: 0, vy: 0,
      dir: Math.random() < .5 ? -1 : 1, face: 1,          // dir: where it is heading, face: how far it has turned
      pitch: 0, want: 0, think: 0,                        // want: up or down, until it thinks again
      base: 2.2 + SIZES[fish.length % 7], len: 2.5, kind: 0, beat: Math.random() * 6, dart: 0
    });
  }
  chooseFish(state.fishKinds);
}

export function swim(dt) {
  const {fish, fingers, gravity, roll} = state;
  const ux = -Math.sin(roll), uy = Math.cos(roll), rx = uy, ry = -ux;   // up and right as the fish feel them
  for (const f of fish) {
    const here = wet(f.x, f.y), L = f.len, lazy = FISH[f.kind].slow || 1;
    if ((f.think -= dt) < 0) { f.think = 1 + Math.random() * 3; f.want = (Math.random() - .5) * 1.1; if (Math.random() < .22) f.dir *= -1; }
    if (wet(f.x + rx * f.dir * L * 1.9, f.y + ry * f.dir * L * 1.9) < .4 && wet(f.x - rx * f.dir * L * 1.9, f.y - ry * f.dir * L * 1.9) > .4) f.dir *= -1;
    let up = f.want;
    const near = L * 1.2 + 2;
    if (wet(f.x + ux * near, f.y + uy * near) < .6) up = -1.6; else if (wet(f.x + ux * near * 1.8, f.y + uy * near * 1.8) < .6) up = Math.min(up, -.4);
    else if (wet(f.x - ux * L * .8, f.y - uy * L * .8) < .3) up = .7;
    for (const finger of fingers) {
      const dx = f.x - finger.x, dy = f.y - finger.y;
      if (dx * dx + dy * dy < 260) { f.dart = 1; f.dir = dx * rx + dy * ry < 0 ? -1 : 1; }
    }
    f.dart = Math.max(0, f.dart - dt * 1.4);
    let ax = 0, ay = 0;
    for (const o of fish) if (o !== f) {
      const dx = f.x - o.x, dy = f.y - o.y, d = Math.hypot(dx, dy), n = (L + o.len) * 1.15;
      if (d < n && d > .01) { ax += dx / d * (1 - d / n) * 38 * lazy; ay += dy / d * (1 - d / n) * 38 * lazy; }
    }
    const go = (9 + 70 * f.dart) * f.dir * lazy, rise = up * (6 + 14 * f.dart) * lazy;
    if (here > .35) {
      const k = 1 - Math.exp(-dt * 3.5);
      const tx = flowX(f.x, f.y) * .75 + rx * go + ux * rise + ax, ty = flowY(f.x, f.y) * .75 + ry * go + uy * rise + ay;
      f.vx += (tx - f.vx) * k; f.vy += (ty - f.vy) * k;
      f.beat += dt * (6 + 22 * f.dart) * lazy;
      if (Math.random() < dt * (.12 + 5 * f.dart)) addBubble(f.x + rx * f.dir * L, f.y + ry * f.dir * L, 0, 0, .2 + Math.random() * .3, 2.5);
    } else { f.vx += gravity.x * dt; f.vy += gravity.y * dt; f.beat += dt * 26; }   // out of the water: drop and flap
    f.x += f.vx * dt; f.y += f.vy * dt;
    const m = L * .75;
    if (f.x < 1 + m || f.x > W + 1 - m) { f.x = clamp(f.x, 1 + m, W + 1 - m); f.vx *= -.2; }
    if (f.y < 1 + m * .7 || f.y > H + 1 - m * .7) { f.y = clamp(f.y, 1 + m * .7, H + 1 - m * .7); f.vy *= -.2; }
    f.face += (f.dir - f.face) * Math.min(1, dt * 7 * lazy);
    f.pitch += ((here > .35 ? clamp(up * .45, -.45, .4) : Math.sin(f.beat) * .6) - f.pitch) * Math.min(1, dt * 4);
  }
}
