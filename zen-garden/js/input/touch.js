// Fingers and mouse on the garden: draw with the chosen tool, or move a rock. Several people can play at once, each with a tool of their own.
import {settings, state} from '../state.js';
import {hands, withHand, hold, drag, haul, onShaft, press} from '../sim/hand.js';
import {TOOLS} from '../sim/tools.js';
import {onRock, pickUp, carry, putDown} from '../sim/rocks.js';

const canvas = document.getElementById('garden');
const PAUSE = 8;                                 // seconds of quiet before auto carries on
const CURVE = .8;                                // units between points on a curve
const fingers = new Map();                       // for each finger: the points it is waiting to go through, and its hand and stroke, or the rock it has
let onMoved = () => { };

const spot = e => { const box = canvas.getBoundingClientRect(); return [(e.clientX - box.left) / state.scale, (e.clientY - box.top) / state.scale]; };

// The tool whose handle is under the finger, or the nearest one that nobody has, or a new one
function handFor(x, y) {
  const free = hands.filter(hand => !hand.busy), far = hand => Math.hypot(hand.x - x, hand.y - y);
  for (const hand of free) { const grip = hand.tool === settings.tool ? withHand(hand, () => onShaft(x, y)) : 0; if (grip) return {hand, grip}; }
  return {hand: free.filter(({seen}) => seen > .3).sort((a, b) => far(a) - far(b))[0] || free[0], grip: 0};
}

export function initTouch(onPress, onRockMoved) {
  onMoved = onRockMoved;
  canvas.onpointerdown = e => {
    if (e.button || fingers.has(e.pointerId)) return;
    const [x, y] = spot(e), {hand, grip: held} = handFor(x, y), rock = !held && onRock(x, y, 1); if (!hand && !rock) return;
    canvas.setPointerCapture(e.pointerId); onPress(); state.busy = true;
    const finger = {waiting: [], ended: false}; fingers.set(e.pointerId, finger);
    if (rock) Object.assign(finger, {rock, x, y, dx: rock.x - x, dy: rock.y - y, lifted: false});
    else {
      const {turn, lean = 0, grip = 0} = TOOLS[settings.tool];
      hand.busy = true; finger.hand = hand; finger.stroke = {last: [x, y], middle: [x, y], begun: !!held, grip: held || grip};
      if (!held) withHand(hand, () => take(finger.stroke, x, y, turn ? Math.PI / 2 : lean));          // the handle comes to the finger, with the head beyond it
    }
  };
  canvas.onpointermove = e => {
    const finger = fingers.get(e.pointerId); if (!finger || finger.ended) return;
    const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const each of all.length ? all : [e]) finger.waiting.push(spot(each));
  };
  canvas.onpointerup = canvas.onpointercancel = e => { const finger = fingers.get(e.pointerId); if (finger) finger.ended = true; };
}

// Brings the tool to the finger, held by the handle if it has one
function take({grip}, x, y, angle) { hold(settings.tool, x - Math.cos(angle) * grip, y - Math.sin(angle) * grip, angle); }
function move(stroke, x, y) {
  const [ax, ay] = stroke.at || [x, y]; stroke.at = [x, y];
  if (stroke.grip) haul(ax, ay, x, y, stroke.grip); else drag(x, y);
}

function follow(stroke, [x, y]) {                // a smooth curve through the middles of the finger's steps
  const {last: [ax, ay]} = stroke, far = Math.hypot(x - ax, y - ay), {turn} = TOOLS[settings.tool];
  if (!stroke.begun) {                           // a rake waits to learn which way it is going before it goes down, with its handle towards the person
    if (far < (turn ? 1.2 : .3)) return;
    stroke.begun = state.drawn = true;
    const a = Math.atan2(y - ay, x - ax), push = Math.sin(a) < -.5;       // going up the screen it is pushed, any other way it is pulled
    if (turn) take(stroke, ax, ay, push ? a + Math.PI : a);
    stroke.at = [ax, ay];
  } else if (far < .15) return;
  const [mx, my] = stroke.middle, ex = (ax + x) / 2, ey = (ay + y) / 2, n = Math.max(1, Math.ceil((Math.hypot(ax - mx, ay - my) + Math.hypot(ex - ax, ey - ay)) / CURVE));
  for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; move(stroke, mx * u * u + 2 * ax * u * t + ex * t * t, my * u * u + 2 * ay * u * t + ey * t * t); }
  stroke.last = [x, y]; stroke.middle = [ex, ey];
}

// Once a frame: does whatever each finger has asked for since the last one
export function play(dt) {
  if (!fingers.size) return;
  state.quiet = PAUSE;
  for (const [id, finger] of [...fingers]) {
    const {waiting, stroke, hand, rock} = finger;
    if (stroke) withHand(hand, () => {
      hand.seen = Math.min(1, hand.seen + dt * 8); hand.lift = Math.max(0, hand.lift - dt * 8);
      for (const point of waiting) follow(stroke, point);
      if (finger.ended) { if (stroke.begun) move(stroke, ...stroke.last); else press(); }
    }); else {
      const [x, y] = waiting.at(-1) || [finger.x, finger.y];
      if (!finger.lifted && !rock.held && Math.hypot(x - finger.x, y - finger.y) > 1) { finger.lifted = true; pickUp(rock); }
      if (finger.lifted && waiting.length) carry(rock, x + finger.dx, y + finger.dy);
    }
    finger.waiting = [];
    if (finger.ended) letGo(id, finger);
  }
}
function letGo(id, {hand, rock, lifted}) {
  fingers.delete(id); if (hand) hand.busy = false;
  if (lifted && rock.held) { putDown(rock); onMoved(); }
  state.busy = fingers.size > 0;
}
export function letGoOfAll() { for (const [id, finger] of [...fingers]) letGo(id, finger); }
