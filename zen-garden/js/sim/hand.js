// The tools in use, one for each person: where each is, which way it faces, and what it does to the sand as it moves
import {turnBetween} from '../config.js';
import {settle} from './sand.js';
import {plough, level} from './carve.js';
import {keepOff, onRock, rim} from './rocks.js';
import {TOOLS} from './tools.js';

const STEP = .35;                            // units between marks
const PUSHED = 2.2;                          // radians: the finger is going this far back towards the head, so it is pushing
const COMB_EVERY = 1;                        // units between combing out what was there

const newHand = () => ({
  tool: 0,                                   // position in TOOLS
  x: 0, y: 0,                                // where it meets the sand
  angle: 0,                                  // the way it faces. A rake's teeth lie across this.
  lift: 1,                                   // 0: in the sand. 1: held above it.
  seen: 0,                                   // 0: put away. 1: in plain view.
  roll: [1, 0, 0, 0, 1, 0, 0, 0, 1],         // how the ball has turned, as a matrix
  uncombed: 0,                               // how far it has gone since it last combed the sand
  busy: false,                               // a finger has it
  idle: 0                                    // seconds since one did
});
export const hands = Array.from({length: 4}, newHand);

// Everything below works on this one. It is the first, which the gardener also uses, except inside withHand.
export let hand = hands[0];
export function withHand(other, work) { const was = hand; hand = other; try { return work(); } finally { hand = was; } }

let marks = 0, settleEvery = 3;              // marks between letting the sand slip

function rollBall(dx, dy, size) {
  const d = Math.hypot(dx, dy); if (!d) return;
  const x = -dy / d, y = dx / d, a = d / size, c = Math.cos(a), s = Math.sin(a), t = 1 - c, m = hand.roll;        // about a level line across the way it is going
  const r = [t * x * x + c, t * x * y, s * y, t * x * y, t * y * y + c, -s * x, -s * y, s * x, c];
  hand.roll = [0, 1, 2].flatMap(row => [0, 1, 2].map(col => r[row * 3] * m[col] + r[row * 3 + 1] * m[3 + col] + r[row * 3 + 2] * m[6 + col]));
}

// Marks the sand between where the tool was and where it is now
function mark(fromX, fromY, fromAngle) {
  const {x, y, angle} = hand, tool = TOOLS[hand.tool];
  if (tool.board) level(x, y, angle, {...tool.board, step: Math.hypot(x - fromX, y - fromY)});
  else {
    const outer = Math.abs(angle - fromAngle) * tool.width / 2;            // the far end of a turning rake covers more ground
    if (tool.comb && (hand.uncombed += Math.hypot(x - fromX, y - fromY) + outer) >= COMB_EVERY) {
      hand.uncombed = 0;
      const way = Math.atan2(y - fromY, x - fromX);
      level(x + Math.cos(way) * 2.2, y + Math.sin(way) * 2.2, angle, {...tool.comb, step: 0, strew: true});
    }
    for (let i = 0; i < tool.teeth; i++) {
      const out = (i - (tool.teeth - 1) / 2) * tool.spacing;
      const ax = fromX - Math.sin(fromAngle) * out, ay = fromY + Math.cos(fromAngle) * out, bx = x - Math.sin(angle) * out, by = y + Math.cos(angle) * out;
      if (!onRock(bx, by, tool.groove.radius * .5)) plough(ax, ay, bx, by, tool.groove);         // otherwise this tooth rides up over the rock
    }
  }
  if (++marks % settleEvery === 0) settle();
}

// A rake works the same both ways round, so it never swings right about to go back the way it came
const facing = (from, to) => { const d = turnBetween(from, to); return from + (d > Math.PI / 2 ? d - Math.PI : d < -Math.PI / 2 ? d + Math.PI : d); };

// One step round the outline of the rock in the way, by the shorter side
function goRound(toX, toY, step, room) {
  const {x, y} = hand, rock = onRock(x, y, room + step * 2); if (!rock) return;
  const px = x - rock.x, py = y - rock.y, side = px * (toY - rock.y) - py * (toX - rock.x) < 0 ? -1 : 1, a = Math.atan2(py, px) + side * step / Math.hypot(px, py), r = rim(rock, a) + room;
  return [rock.x + Math.cos(a) * r, rock.y + Math.sin(a) * r];
}

// Draws the tool through the sand to a point, sliding round any rock on the way.
// square: keep facing the same way instead of turning to follow. A number is the angle to have turned to on arrival.
// step: units between marks. Longer is quicker and a little less fine.
export function drag(toX, toY, square = false, step = STEP) {
  const tool = TOOLS[hand.tool];
  settleEvery = step > STEP ? 20 : 3;
  [toX, toY] = keepOff(toX, toY, tool.clear);                              // as near as a rock allows
  for (let most = 20 + 4 * Math.hypot(toX - hand.x, toY - hand.y) / step; most > 0; most--) {
    const {x, y, angle} = hand, dx = toX - x, dy = toY - y, left = Math.hypot(dx, dy);
    if (left < 1e-3) return;
    const s = Math.min(step, left) / left;
    let [nx, ny] = keepOff(x + dx * s, y + dy * s, tool.clear);
    if (Math.hypot(toX - nx, toY - ny) > left - step * s * .3) [nx, ny] = goRound(toX, toY, step, tool.clear) || [nx, ny];
    const gone = Math.hypot(nx - x, ny - y);
    if (typeof square === 'number') hand.angle += turnBetween(angle, square) * s;
    else if (tool.turn && !square) hand.angle += (facing(angle, Math.atan2(ny - y, nx - x)) - angle) * (1 - Math.exp(-gone / tool.turn));
    if (tool.size) rollBall(nx - x, ny - y, tool.size);
    hand.x = nx; hand.y = ny;
    mark(x, y, angle);
  }
}
// Holding a tool by its handle. grip: how far the finger is from the head.
// Pulled, the head trails behind the finger. Pushed, it goes ahead. Either way it swings into line, as if on a loose wrist.
export function haul(fromX, fromY, toX, toY, grip) {
  const far = Math.hypot(toX - fromX, toY - fromY), {angle} = hand;
  let face = angle;
  if (far && TOOLS[hand.tool].turn) {
    let turn = turnBetween(angle, Math.atan2(toY - fromY, toX - fromX));
    if (Math.abs(turn) > PUSHED) turn -= Math.sign(turn) * Math.PI;
    face += Math.sin(turn) * Math.min(1, far / grip);
  }
  drag(toX - Math.cos(face) * grip, toY - Math.sin(face) * grip, face);
}
// How far up the handle a point is, if it is on the handle of the tool in view, or 0
export function onShaft(x, y) {
  const {shaft} = TOOLS[hand.tool]; if (!shaft || hand.seen < .3) return 0;
  const dx = x - hand.x, dy = y - hand.y, c = Math.cos(hand.angle), s = Math.sin(hand.angle), along = dx * c + dy * s;
  return along > 4 && along < shaft + 3 && Math.abs(dy * c - dx * s) < 5 ? Math.min(along, shaft) : 0;
}
export function press() { mark(hand.x, hand.y, hand.angle); }              // sets it down without moving

export function hold(tool, x, y, angle = hand.angle) {
  Object.assign(hand, {tool, angle}); [hand.x, hand.y] = keepOff(x, y, TOOLS[tool].clear);
}
