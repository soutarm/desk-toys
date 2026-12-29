// Fingers and mouse on the garden: draw with the chosen tool, or move a rock
import {settings, state} from '../state.js';
import {hand, hold, drag, haul, onShaft, press} from '../sim/hand.js';
import {TOOLS} from '../sim/tools.js';
import {onRock, pickUp, carry, putDown} from '../sim/rocks.js';

const canvas = document.getElementById('garden');
const PAUSE = 8;                                 // seconds of quiet before auto carries on
const CURVE = .8;                                // units between points on a curve
let id = null, waiting = [], stroke = null, grabbed = null, lifted = false, ended = false, onMoved = () => { };

const spot = e => { const box = canvas.getBoundingClientRect(); return [(e.clientX - box.left) / state.scale, (e.clientY - box.top) / state.scale]; };

export function initTouch(onPress, onRockMoved) {
  onMoved = onRockMoved;
  canvas.onpointerdown = e => {
    if (id !== null || e.button) return;
    canvas.setPointerCapture(e.pointerId); id = e.pointerId; waiting = []; ended = false; state.busy = true;
    const [x, y] = spot(e), held = hand.tool === settings.tool ? onShaft(x, y) : 0, rock = !held && onRock(x, y, 1);
    onPress();
    if (rock) { grabbed = {rock, x, y, dx: rock.x - x, dy: rock.y - y}; lifted = false; }
    else {
      const {turn, lean = 0, grip = 0} = TOOLS[settings.tool];
      stroke = {last: [x, y], middle: [x, y], begun: !!held, grip: held || grip};
      if (!held) take(x, y, turn ? Math.PI / 2 : lean);          // the handle comes to the finger, with the head beyond it
    }
  };
  canvas.onpointermove = e => {
    if (e.pointerId !== id) return;
    const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const each of all.length ? all : [e]) waiting.push(spot(each));
  };
  canvas.onpointerup = canvas.onpointercancel = e => { if (e.pointerId === id) ended = true; };
}

// Brings the tool to the finger, held by the handle if it has one
function take(x, y, angle) {
  const {grip} = stroke; hold(settings.tool, x - Math.cos(angle) * grip, y - Math.sin(angle) * grip, angle);
}
function move(x, y) {
  const [ax, ay] = stroke.at || [x, y]; stroke.at = [x, y];
  if (stroke.grip) haul(ax, ay, x, y, stroke.grip); else drag(x, y);
}

function follow([x, y]) {                        // a smooth curve through the middles of the finger's steps
  const {last: [ax, ay]} = stroke, far = Math.hypot(x - ax, y - ay), {turn} = TOOLS[settings.tool];
  if (!stroke.begun) {                           // a rake waits to learn which way it is going before it goes down, with its handle towards the person
    if (far < (turn ? 1.2 : .3)) return;
    stroke.begun = state.drawn = true;
    const a = Math.atan2(y - ay, x - ax), push = Math.sin(a) < -.5;       // going up the screen it is pushed, any other way it is pulled
    if (turn) take(ax, ay, push ? a + Math.PI : a);
    stroke.at = [ax, ay];
  } else if (far < .15) return;
  const [mx, my] = stroke.middle, ex = (ax + x) / 2, ey = (ay + y) / 2, n = Math.max(1, Math.ceil((Math.hypot(ax - mx, ay - my) + Math.hypot(ex - ax, ey - ay)) / CURVE));
  for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; move(mx * u * u + 2 * ax * u * t + ex * t * t, my * u * u + 2 * ay * u * t + ey * t * t); }
  stroke.last = [x, y]; stroke.middle = [ex, ey];
}

// Once a frame: does whatever the finger has asked for since the last one
export function play(dt) {
  if (id === null) return;
  state.quiet = PAUSE;
  if (stroke) {
    hand.seen = Math.min(1, hand.seen + dt * 8); hand.lift = Math.max(0, hand.lift - dt * 8);
    for (const point of waiting) follow(point);
    if (ended) { if (stroke.begun) move(...stroke.last); else press(); }
  } else {
    const [x, y] = waiting.at(-1) || [grabbed.x, grabbed.y], {rock} = grabbed;
    hand.seen = Math.max(0, hand.seen - dt * 4);
    if (!lifted && Math.hypot(x - grabbed.x, y - grabbed.y) > 1) { lifted = true; pickUp(rock); }
    if (lifted && waiting.length) carry(rock, x + grabbed.dx, y + grabbed.dy);
  }
  waiting = [];
  if (ended) letGoOfAll();
}
export function letGoOfAll() {
  if (grabbed && lifted) { putDown(grabbed.rock); onMoved(); }
  id = null; stroke = grabbed = null; lifted = ended = false; state.busy = false;
}
