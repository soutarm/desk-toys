// The boat meeting a fish or the plane. Both get a knock from it, and what happened is passed on to be heard and felt.
import {clamp} from '../config.js';
import {state} from '../state.js';
import {SHAPES} from './boat.js';

const REST = .8;                  // seconds before the same two can bump again
const SOFT = 6;                   // slower than this they only brush past each other

// Returns what has just happened. kind: 'fish' or 'plane'. hard: 0 to 1. size: of the fish, about 1 for a goldfish.
export function bump(dt) {
  const {boat: o, fish, plane, roll} = state, hits = [];
  for (const f of fish) f.rest = Math.max(0, (f.rest || 0) - dt); plane.rest = Math.max(0, (plane.rest || 0) - dt);
  if (!o) return hits;
  const {len, low, deck, hull, knobs} = SHAPES[state.boatKind], c = Math.cos(o.a), s = Math.sin(o.a);

  for (const f of fish) {
    const dx = f.x - o.x, dy = f.y - o.y, lx = dx * c + dy * s, ly = -dx * s + dy * c;                      // where the fish is as the boat sees it
    let ax = lx - clamp(lx, -len, len), ay = ly - clamp(ly, low, deck), d = Math.hypot(ax, ay);
    if (d > f.len * .55) { if (d > f.len * .8) f.met = false; continue; }
    if (f.met || f.rest) continue;
    if (d < .01) { ax = lx; ay = ly; d = Math.hypot(ax, ay) || 1; }
    const nx = (ax * c - ay * s) / d, ny = (ax * s + ay * c) / d, meet = (o.vx - o.w * dy - f.vx) * nx + (o.vy + o.w * dx - f.vy) * ny;
    if (meet < SOFT) continue;
    const hard = clamp(meet / 80, .1, 1), size = f.len / 2.5; f.met = true; f.rest = REST;
    f.vx += nx * (25 + 60 * hard); f.vy += ny * (25 + 60 * hard); f.dart = Math.max(f.dart, .4 + .6 * hard); f.dir = nx * Math.cos(roll) + ny * Math.sin(roll) < 0 ? -1 : 1;       // off it goes
    o.vx -= nx * 14 * hard * size; o.vy -= ny * 14 * hard * size;
    hits.push({kind: 'fish', hard, size, x: f.x});
  }

  if (!plane.flying) { plane.met = false; return hits; }
  const near = [...hull, ...knobs].some(([lx, ly]) => ((o.x + lx * c - ly * s - plane.x) / (plane.size * .9)) ** 2 + ((o.y + lx * s + ly * c - plane.y) / (plane.size * .4)) ** 2 < 1);
  if (near && !plane.met && !plane.rest) {
    const above = o.y > plane.y ? 1 : -1, hard = clamp(Math.hypot(o.vx - 10, o.vy) / 110, .25, 1); plane.met = true; plane.rest = REST;
    plane.push = -above * (25 + 35 * hard); o.vx += 25; o.vy += above * 45; o.w -= above * 1.5;
    hits.push({kind: 'plane', hard, size: 1, x: plane.x});
  } else if (!near) plane.met = false;
  return hits;
}
