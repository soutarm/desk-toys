// The patterns the garden draws for itself, with whichever tool is chosen. Each is a list of strokes, made when the pattern begins:
//   {tool, path(), square, ring}
// path() is only worked out when its turn comes, so it goes round the rocks where they are by then.
// ring: goes round a rock, so it still fits if the garden changes shape.
// square: the angle a rake keeps to, where it should not turn to follow the path.
import {between} from '../config.js';
import {W, H} from '../sim/sand.js';
import {rocks} from '../sim/rocks.js';
import {TOOLS} from '../sim/tools.js';
import {line, wave, spiral, ring, steer, cut} from './paths.js';

const OVER = 4;                                            // how far a stroke runs past the edge
const RINGS = {stick: 4, board: 0};                        // how many go round each rock, if not one
const RING_APART = 4;                                      // between the rings of a tool that draws one line at a time
const either = () => Math.random() < .5;

const combs = tool => !!(TOOLS[tool].comb || TOOLS[tool].board);        // clears what was there as it goes, so strokes can overlap
const ringsOf = tool => RINGS[TOOLS[tool].id] ?? 1;
const clearOf = tool => TOOLS[tool].clear + 1;
const firstRing = tool => combs(tool) ? 1.5 + TOOLS[tool].width / 2 : TOOLS[tool].clear + 2;
// How near a rock the lines may come. A rake goes close and rakes its rings over the top. A single point has to leave them room.
const roomOf = tool => combs(tool) ? clearOf(tool) : firstRing(tool) + (ringsOf(tool) - 1) * RING_APART + TOOLS[tool].apart * .6;
const lay = (tool, path) => combs(tool) ? [steer(path, clearOf(tool))] : cut(path, roomOf(tool), OVER + 1);

// Side by side passes that fill the garden. across: runs from side to side, not top to bottom.
function passes(tool, across, make, square) {
  const span = across ? H : W, n = Math.ceil(span / TOOLS[tool].apart), apart = TOOLS[tool].apart, first = (span - n * apart) / 2 + apart / 2;
  return Array.from({length: n}, (_, i) => ({tool, square, path: () => { const p = make(first + i * apart); return lay(tool, i % 2 ? p.reverse() : p); }}));
}

// Rings round every rock, drawn last so that they lie on top
function rings(tool, list = rocks) {
  return [...list].sort((a, b) => a.y - b.y).flatMap(rock => Array.from({length: ringsOf(tool)}, (_, i) => {
    const start = between(0, 6.28), way = either() ? 1 : -1, away = firstRing(tool) + i * RING_APART;
    return {tool, ring: true, path: () => rocks.includes(rock) ? cut(ring(rock, away, start, way), Math.min(1, clearOf(tool))) : []};
  }));
}

function lines(tool) {
  const across = Math.random() < .35;
  return [...passes(tool, across, at => across ? line(-OVER, at, W + OVER, at) : line(at, -OVER, at, H + OVER)), ...rings(tool)];
}
function waves(tool) {
  const across = W > H ? either() : Math.random() < .7, length = across ? W : H, long = length / Math.round(length / between(48, 64)), tall = long * between(.09, .115), start = between(0, 6.28);
  const strokes = passes(tool, across, at => across ? wave(-OVER, at, W + OVER, at, tall, long, start) : wave(at, -OVER, at, H + OVER, tall, long, start), across ? 0 : Math.PI / 2);
  return [...strokes, ...rings(tool)];
}
const corner = (x, y) => Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => Math.hypot(a - x, b - y)));

// One long spiral from a rock to the corners, like a stone dropped in a pond
function ripples(tool) {
  const rock = rocks[0], {apart} = TOOLS[tool], [x, y, from] = rock ? [rock.x, rock.y, rock.r * 1.2 + (combs(tool) ? apart / 2 : roomOf(tool))] : [W * between(.35, .65), H * between(.35, .65), apart / 2];
  const whole = spiral(x, y, from, corner(x, y) + apart / 2, apart, between(0, 6.28), either() ? 1 : -1);
  return [{tool, path: () => cut(whole, roomOf(tool), 8)}, ...rings(tool, rocks.slice(1)), ...rings(tool, rocks.slice(0, 1))];
}

// Squares filled by turns down and across
function chequer(tool) {
  const {apart} = TOOLS[tool], side = combs(tool) ? apart : apart * Math.round(23 / apart), each = Math.round(side / apart);
  const nx = Math.max(2, Math.round(W / side)), ny = Math.max(2, Math.round(H / side)), w = W / nx, h = H / ny, strokes = [];
  for (const across of [false, true]) for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
    const i = j % 2 ? nx - 1 - k : k, x = i * w, y = j * h;
    if ((i + j) % 2 !== +across) continue;
    for (let n = 0; n < each; n++) {
      const t = (n + .5) / each;
      strokes.push({tool, path: () => { const p = across ? line(x + 1, y + h * t, x + w - 1, y + h * t) : line(x + w * t, y + 1, x + w * t, y + h - 1); return cut(n % 2 ? p.reverse() : p, roomOf(tool)); }});
    }
  }
  return [...strokes, ...rings(tool)];
}
// A wide spiral from near the middle, that keeps clear of the rings
function rolling(tool) {
  const x = W * between(.42, .58), y = H * between(.42, .58), {apart, width} = TOOLS[tool], from = combs(tool) ? apart / 2 : 1;
  const whole = spiral(x, y, from, corner(x, y), apart, between(0, 6.28), either() ? 1 : -1), room = combs(tool) ? firstRing(tool) + width / 2 : roomOf(tool);
  return [...rings(tool), {tool, path: () => cut(whole, ringsOf(tool) ? room : clearOf(tool), 6)}];
}

export const PATTERNS = [lines, waves, ripples, chequer, rolling];
export const OPENING = [0, 1, 2];                          // the ones that look well half drawn
