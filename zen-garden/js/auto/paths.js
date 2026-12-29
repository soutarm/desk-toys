// Shapes for a tool to follow. A path is a list of points, [x, y], close together.
import {smooth} from '../config.js';
import {W, H} from '../sim/sand.js';
import {rocks, rim} from '../sim/rocks.js';

const FINE = 1;                       // units between points

export function line(ax, ay, bx, by) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / FINE));
  return Array.from({length: n + 1}, (_, i) => [ax + (bx - ax) * i / n, ay + (by - ay) * i / n]);
}
export function wave(ax, ay, bx, by, tall, long, start) {        // a line that sways from side to side
  const length = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / length, uy = (by - ay) / length;
  return line(ax, ay, bx, by).map(([x, y]) => { const s = tall * Math.sin((ux * x + uy * y) / long * Math.PI * 2 + start); return [x - Math.abs(uy) * s, y + Math.abs(ux) * s]; });
}
export function spiral(cx, cy, from, to, pitch, start, way) {
  const path = [];
  for (let a = 0, r = from; r < to; r = from + pitch * a / (Math.PI * 2)) {
    path.push([cx + Math.cos(start + a * way) * r, cy + Math.sin(start + a * way) * r]);
    a += FINE / Math.max(r, 2);
  }
  return path;
}
export function ring(rock, away, start, way) {                   // follows the outline near the rock, and rounds off further out
  const path = [], round = smooth(4, 34, away), n = Math.ceil((rock.r + away) * Math.PI * 2 / FINE);
  for (let i = 0; i <= n + 3; i++) { const a = start + way * i / n * Math.PI * 2, r = rim(rock, a) * (1 - round) + rock.r * 1.12 * round + away; path.push([rock.x + Math.cos(a) * r, rock.y + Math.sin(a) * r]); }
  return path;
}

// Bends a path smoothly round any rock in its way
export function steer(path, room) {
  return path.map(([x, y], i) => {
    const [ax, ay] = path[Math.max(0, i - 1)], [bx, by] = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / l, uy = (by - ay) / l;
    let push = 0;
    for (const rock of rocks) {
      if (rock.held) continue;
      const dx = x - rock.x, dy = y - rock.y, along = dx * ux + dy * uy, side = -dx * uy + dy * ux, need = rock.r * 1.2 + room, reach = need * 2;
      if (Math.abs(side) < need && Math.abs(along) < reach) push += (side < 0 ? -1 : 1) * (need - Math.abs(side)) * (.5 + .5 * Math.cos(along / reach * Math.PI));
    }
    return [x - uy * push, y + ux * push];
  });
}

// Splits a path wherever it leaves the garden or meets a rock: the tool is lifted over these parts
export function cut(path, room, edge = 5) {
  const parts = [];
  let part = [];
  for (const [x, y] of path) {
    const clear = x > -edge && y > -edge && x < W + edge && y < H + edge && !rocks.some(rock => !rock.held && Math.hypot(x - rock.x, y - rock.y) < rim(rock, Math.atan2(y - rock.y, x - rock.x)) + room);
    if (clear) part.push([x, y]); else if (part.length) { parts.push(part); part = []; }
  }
  if (part.length) parts.push(part);
  return parts.filter(p => p.length > 12);
}
