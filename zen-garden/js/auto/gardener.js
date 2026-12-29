// Rakes the garden by itself: draws a pattern stroke by stroke, rests, smooths the sand, and begins another
import {clamp, smooth, turnBetween} from '../config.js';
import {hand, drag, hold} from '../sim/hand.js';
import {TOOLS, toolCalled} from '../sim/tools.js';
import {settle, W, H} from '../sim/sand.js';
import {breeze, startBreeze} from '../sim/breeze.js';
import {PATTERNS, OPENING} from './patterns.js';

const PACE = 12, CARRY = 30;                 // units a second in the sand, and above it
const RAISE = .9, LOWER = .8, REST = 20;     // seconds
const TURN = 40;                             // milliseconds
const FIRST_REST = 45;                       // longer with the garden that is there on opening

let plan = [], paths = [], path = null, now = null, at = 0, using = 0;       // using: the tool the pattern is drawn with
let doing = 'next', clock = 0, from = null, pattern = -1, rest = FIRST_REST;

function choose(list) {
  const others = list.filter(i => i !== pattern);
  pattern = others[Math.random() * others.length | 0];
  plan = PATTERNS[pattern](using); paths = [];
}
function nextPath() {                         // the next part of this stroke, or of the next one that has any
  while (!paths.length && plan.length) { now = plan.shift(); paths = now.path(); }
  path = paths.shift() || null; at = 0;
  return path;
}
const heading = p => { const [ax, ay] = p[0], [bx, by] = p[Math.min(3, p.length - 1)]; return Math.atan2(by - ay, bx - ax); };
const square = () => now.square !== undefined;
const facing = () => {                        // the handle leads, so the rake is pulled
  const way = heading(path);
  return !square() ? TOOLS[now.tool].turn ? way : TOOLS[now.tool].lean || 0 : Math.abs(turnBetween(now.square, way)) < Math.PI / 2 ? now.square : now.square + Math.PI;
};

// Works through most of a pattern at once, so that the garden opens already raked. leave: how many strokes are left to watch.
// Done in short turns, with a breath between them, so that the page never seems stuck.
// A board would only smooth it, so a rake draws the first pattern and leaves the board something to do.
export async function rakeAhead(leave, tool = 0) {
  using = TOOLS[tool].board ? toolCalled('wide-rake') : tool; if (using !== tool) leave = 0;
  choose(OPENING); rest = FIRST_REST;
  let began = performance.now();
  while ((plan.length > leave || paths.length) && nextPath()) {
    hold(now.tool, ...path[0], facing());
    for (let i = 0; i < path.length; i++) {
      drag(...path[i], square(), .7);
      if (performance.now() - began > TURN) { await new Promise(done => setTimeout(done)); began = performance.now(); }
    }
  }
  for (let i = 0; i < 24 && settle(); i++);
  hand.lift = 1; hand.seen = 0; doing = 'next'; path = null;
}

// Someone else has the tool. The rest of the pattern waits.
export function letGo() {
  if (path) { const left = doing === 'draw' ? path.slice(at) : path; if (left.length > 5) paths.unshift(left); }
  path = null; if (doing !== 'smooth') doing = 'next';
}
// Only the rings still fit. grew: there is bare sand to fill, so a new pattern is begun instead.
export function gardenReshaped(grew = false) {
  letGo(); paths = []; plan = grew ? [] : plan.filter(stroke => stroke.ring);
  if (grew) using = -1;
}
export const smoothFirst = () => { plan = []; paths = []; path = null; doing = 'smooth'; };          // whatever was drawn is being swept away

export function garden(dt, pace, tool = using) {
  clock += dt;
  if (tool !== using && doing !== 'smooth') {                             // another tool was picked: a new pattern, for that one
    using = tool; path = null;
    if (TOOLS[tool].comb || TOOLS[tool].board) { choose(PATTERNS.map((_, i) => i)); doing = 'next'; }        // it clears its own way
    else { plan = []; paths = []; startBreeze(); doing = 'smooth'; }                                         // a single point needs clean sand
  }
  if (doing === 'next') {
    if (!nextPath()) { doing = 'rest'; clock = 0; return; }
    const [x, y] = path[0], goal = facing();
    if (hand.tool !== now.tool || hand.seen < .05) {                      // a different tool comes in from the nearer side
      from = {swap: hand.seen > .05, x: hand.x, y: hand.y, angle: hand.angle};
    } else from = {x: hand.x, y: hand.y, angle: hand.angle};
    from.goal = goal; from.lift = hand.lift; doing = from.swap ? 'away' : 'over'; clock = 0;
    if (!from.swap && hand.seen < .05) arrive(x, y, goal);
  } else if (doing === 'away') {                                          // puts the last tool away
    hand.lift = Math.max(hand.lift, clamp(from.lift + clock / RAISE, 0, 1));
    hand.seen = 1 - smooth(.5, 1.6, clock);
    if (hand.seen <= 0) { arrive(...path[0], from.goal); doing = 'over'; clock = 0; }
  } else if (doing === 'over') {                                          // lifts, crosses and comes down
    const [x, y] = path[0], far = Math.hypot(x - from.x, y - from.y), time = Math.max(.9, far / CARRY * 1.4), up = (1 - from.lift) * RAISE;
    const t = smooth(0, 1, (clock - up * .6) / time);
    hand.seen = Math.min(1, hand.seen + dt * 1.6);
    hand.x = from.x + (x - from.x) * t; hand.y = from.y + (y - from.y) * t; hand.angle = from.angle + turnBetween(from.angle, from.goal) * t;
    const down = clock - up * .6 - time * .92;
    hand.lift = down > 0 ? 1 - smooth(0, LOWER, down) : Math.max(from.lift, smooth(0, RAISE, clock + from.lift * RAISE));
    if (down >= LOWER) { hold(now.tool, x, y, from.goal); hand.lift = 0; doing = 'draw'; at = 0; }
  } else if (doing === 'draw') {
    let left = dt * PACE * pace * clamp(.15 + at * .12, .15, 1);       // eases into the stroke, then keeps an even pace
    while (left > 0 && at < path.length) {
      const [x, y] = path[at], d = Math.hypot(x - hand.x, y - hand.y), s = Math.min(1, left / (d || 1)), wasX = hand.x, wasY = hand.y;
      drag(hand.x + (x - hand.x) * s, hand.y + (y - hand.y) * s, square());
      left -= Math.max(d * s, .001);
      if (s >= 1 || Math.hypot(hand.x - wasX, hand.y - wasY) < 1e-4) at++;
    }
    if (at >= path.length) { path = null; doing = 'next'; }
  } else if (doing === 'rest') {                                          // time to look at it
    hand.lift = Math.max(hand.lift, smooth(0, RAISE, clock)); hand.seen = Math.min(hand.seen, 1 - smooth(.8, 2, clock));
    if (clock > rest) { rest = REST; startBreeze(); doing = 'smooth'; }
  } else if (doing === 'smooth') {
    hand.lift = Math.min(1, hand.lift + dt / RAISE); hand.seen = Math.max(0, hand.seen - dt);
    if (breeze.at < 0 && !breeze.shaken) { using = tool; choose(PATTERNS.map((_, i) => i)); doing = 'next'; }
  }
}

function arrive(x, y, angle) {                                            // appears a little way off, on the side nearer the middle
  const dx = W / 2 - x, dy = H / 2 - y, d = Math.hypot(dx, dy) || 1;
  Object.assign(hand, {tool: now.tool, x: x + dx / d * 14, y: y + dy / d * 14, angle, lift: 1, seen: 0});
  from = {x: hand.x, y: hand.y, angle, goal: angle, lift: 1};
}
