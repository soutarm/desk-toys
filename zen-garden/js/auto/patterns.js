// The patterns the garden draws for itself. Each is a list of strokes, made when the pattern begins:
//   {tool, path(), square, ring}
// path() is only worked out when its turn comes, so it goes round the rocks where they are by then.
// ring: goes round a rock, so it still fits if the garden changes shape.
// square: the angle a rake keeps to, where it should not turn to follow the path.
import {between} from '../config.js';
import {W, H} from '../sim/sand.js';
import {rocks} from '../sim/rocks.js';
import {TOOLS, toolCalled} from '../sim/tools.js';
import {line, wave, spiral, ring, steer, cut} from './paths.js';

const OVER = 4;                                            // how far a stroke runs past the edge
const wide = toolCalled('wide-rake'), fine = toolCalled('fine-rake'), ball = toolCalled('ball');
const either = () => Math.random() < .5;

// Side by side passes that fill the garden. along: runs the long way of the screen.
function passes(tool, across, make, square) {
  const span = across ? H : W, width = TOOLS[tool].width, n = Math.ceil(span / width), first = (span - n * width) / 2 + width / 2;
  return Array.from({length: n}, (_, i) => ({tool, square, path: () => { const p = make(first + i * width); return [i % 2 ? p.reverse() : p]; }}));
}
const clearOf = tool => TOOLS[tool].clear + 1;

// Rings round every rock, drawn last so that they lie on top
function rings(list = rocks, most = 2) {
  return [...list].sort((a, b) => a.y - b.y).flatMap(rock => {
    const start = between(0, 6.28), way = either() ? 1 : -1, {width} = TOOLS[fine];
    const room = Math.min(...rocks.map(other => other === rock ? Infinity : Math.hypot(other.x - rock.x, other.y - rock.y) - other.r - rock.r)), many = rock.r > 6.5 && room > width * 3 ? most : 1;       // a second ring where it will not run over a neighbour's
    return Array.from({length: many}, (_, i) => ({tool: fine, ring: true, path: () => rocks.includes(rock) ? cut(ring(rock, 1.5 + width * (i + .5), start + i * .7, way), 1) : []}));
  });
}

function lines() {
  const across = Math.random() < .35;
  return [...passes(wide, across, at => steer(across ? line(-OVER, at, W + OVER, at) : line(at, -OVER, at, H + OVER), clearOf(wide))), ...rings()];
}
function waves() {
  const across = W > H ? either() : Math.random() < .7, length = across ? W : H, long = length / Math.round(length / between(48, 64)), tall = long * between(.09, .115), start = between(0, 6.28);
  const strokes = passes(wide, across, at => steer(across ? wave(-OVER, at, W + OVER, at, tall, long, start) : wave(at, -OVER, at, H + OVER, tall, long, start), clearOf(wide)), across ? 0 : Math.PI / 2);
  return [...strokes, ...rings()];
}
// One long spiral from a rock to the corners, like a stone dropped in a pond
function ripples() {
  const rock = rocks[0], {width} = TOOLS[wide], [x, y, from] = rock ? [rock.x, rock.y, rock.r * 1.2 + width / 2] : [W * between(.35, .65), H * between(.35, .65), width / 2];
  const far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => Math.hypot(a - x, b - y))) + width / 2, start = between(0, 6.28), way = either() ? 1 : -1;
  const whole = spiral(x, y, from, far, width, start, way);
  return [{tool: wide, path: () => cut(whole, clearOf(wide), 8)}, ...rings(rocks.slice(1), 1), ...rings(rocks.slice(0, 1), 1)];
}

// Squares raked by turns down and across
function chequer() {
  const nx = Math.max(2, Math.round(W / TOOLS[wide].width)), ny = Math.max(2, Math.round(H / TOOLS[wide].width)), w = W / nx, h = H / ny, strokes = [];
  for (const across of [false, true]) for (let j = 0; j < ny; j++) for (let k = 0; k < nx; k++) {
    const i = j % 2 ? nx - 1 - k : k, x = (i + .5) * w, y = (j + .5) * h;
    if ((i + j) % 2 !== +across) continue;
    strokes.push({tool: wide, path: () => cut(across ? line(x - w / 2 + 1, y, x + w / 2 - 1, y) : line(x, y - h / 2 + 1, x, y + h / 2 - 1), clearOf(wide))});
  }
  return [...strokes, ...rings(rocks, 1)];
}
// A ball rolled in a wide spiral
function rolling() {
  const x = W * between(.42, .58), y = H * between(.42, .58), far = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([a, b]) => Math.hypot(a - x, b - y)));
  const whole = spiral(x, y, 1, far, 11.5, between(0, 6.28), either() ? 1 : -1);
  return [...rings(rocks, 1), {tool: ball, path: () => cut(whole, TOOLS[fine].width + TOOLS[ball].clear, 6)}];         // the ball stays off the rings, as its groove is too deep to rake out
}

export const PATTERNS = [lines, waves, ripples, chequer, rolling];
export const OPENING = [0, 1, 2];                          // the ones that look well half drawn
