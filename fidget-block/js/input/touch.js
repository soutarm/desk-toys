// Fingers and mouse. A press on something on the front works it, and several people can do that at once. A swipe anywhere else turns the block. So do the arrow keys and buttons.
import {state} from '../state.js';
import {across, ray} from '../frame.js';
import {facing, frontSide, turning, undo, rollOver, grab, drag, drop} from '../sim/block.js';

const canvas = document.getElementById('block'), HIGH = .12, START = 9;          // HIGH: how far the parts stand out. START: pixels before a swipe counts
const MOST = 6, playing = new Map();                     // for each finger working something: {side, time}
let turner = null;                                       // the one finger turning the block: {id, x, y, way}

// Where a press lands on a side: across and up, -1 to 1
function spot(side, e) {
  const {view} = state, m = facing(), from = undo(m, [view.at[0], view.at[1] - 1, view.at[2]]), way = undo(m, ray(view, e.offsetX, e.offsetY)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const t = (1 + (side.play.HIGH ?? HIGH) - dot(from, side.out)) / dot(way, side.out), p = from.map((v, i) => v + way[i] * t); return [dot(p, side.right), dot(p, side.up)];
}
export function initTouch(onPress) {
  // Holding a finger still would make the phone give a long press buzz of its own
  canvas.addEventListener('touchstart', e => e.preventDefault(), {passive: false}); canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (!state.view || playing.size >= MOST || turner) return;
    canvas.setPointerCapture(e.pointerId); onPress(); const id = e.pointerId;
    if (!turning()) { const side = frontSide(), [x, y] = spot(side, e); if (Math.abs(x) < 1 && Math.abs(y) < 1 && side.play.press(x, y, id)) { playing.set(id, {side, time: e.timeStamp}); canvas.classList.add('holding'); return; } }
    if (!playing.size) turner = {id, x: e.offsetX, y: e.offsetY, time: e.timeStamp, speed: 0};       // never while someone is using what is on it
  };
  canvas.onpointermove = e => {
    const finger = playing.get(e.pointerId);
    if (finger) { finger.side.play.move(...spot(finger.side, e), false, (e.timeStamp - finger.time) / 1000, e.pointerId); finger.time = e.timeStamp; return; }
    if (e.pointerId !== turner?.id) return;
    const dx = e.offsetX - turner.x, dy = e.offsetY - turner.y;
    if (!turner.way) { if (Math.hypot(dx, dy) < START) return; turner.way = Math.abs(dx) > Math.abs(dy) ? 'y' : 'x'; turner.last = 0; grab(turner.way); }
    const angle = across(state.view, turner.way === 'y' ? dx : dy), dt = Math.max((e.timeStamp - turner.time) / 1000, .004);
    turner.speed += ((angle - turner.last) / dt - turner.speed) * .5; turner.last = angle; turner.time = e.timeStamp; drag(angle);
  };
  canvas.onpointerup = canvas.onpointercancel = e => {
    const finger = playing.get(e.pointerId);
    if (finger) { playing.delete(e.pointerId); finger.side.play.release(e.pointerId); if (!playing.size) canvas.classList.remove('holding'); }
    else if (e.pointerId === turner?.id) { if (turner.way) drop(e.timeStamp - turner.time > 80 ? 0 : turner.speed); turner = null; }
  };
  const WAYS = {left: ['y', 1], right: ['y', -1], up: ['x', 1], down: ['x', -1]};
  for (const button of document.querySelectorAll('#arrows button')) button.onclick = () => { onPress(); if (!playing.size) rollOver(...WAYS[button.dataset.way]); };
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;               // the browser's own shortcuts
    const way = WAYS[{ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down'}[e.key]]; if (!way || turner || playing.size || e.target.tagName === 'INPUT' || e.target.role === 'radio') return;
    e.preventDefault(); onPress(); rollOver(...way);
  });
}
