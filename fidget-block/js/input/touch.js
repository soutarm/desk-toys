// Fingers and mouse. A press on something on the front works it. A swipe anywhere else turns the block. So do the arrow keys and buttons.
import {state} from '../state.js';
import {across, ray} from '../frame.js';
import {facing, frontSide, turning, undo, rollOver, grab, drag, drop} from '../sim/block.js';

const canvas = document.getElementById('block'), HIGH = .12, START = 9;          // HIGH: how far the parts stand out. START: pixels before a swipe counts
let finger = null;                                       // {id, play} works something, {id, x, y, way} turns the block

// Where a press lands on a side: across and up, -1 to 1
function spot(side, e) {
  const {view} = state, m = facing(), from = undo(m, [view.at[0], view.at[1] - 1, view.at[2]]), way = undo(m, ray(view, e.offsetX, e.offsetY)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const t = (1 + (side.play.HIGH ?? HIGH) - dot(from, side.out)) / dot(way, side.out), p = from.map((v, i) => v + way[i] * t); return [dot(p, side.right), dot(p, side.up)];
}
export function initTouch(onPress) {
  // Holding a finger still would make the phone give a long press buzz of its own
  canvas.addEventListener('touchstart', e => e.preventDefault(), {passive: false}); canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (finger || !state.view) return;
    canvas.setPointerCapture(e.pointerId); onPress();
    if (!turning()) { const side = frontSide(), [x, y] = spot(side, e); if (Math.abs(x) < 1 && Math.abs(y) < 1 && side.play.press(x, y)) { finger = {id: e.pointerId, side, time: e.timeStamp}; canvas.classList.add('holding'); return; } }
    finger = {id: e.pointerId, x: e.offsetX, y: e.offsetY, time: e.timeStamp, speed: 0};
  };
  canvas.onpointermove = e => {
    if (e.pointerId !== finger?.id) return;
    if (finger.side) { finger.side.play.move(...spot(finger.side, e), false, (e.timeStamp - finger.time) / 1000); finger.time = e.timeStamp; return; }
    const dx = e.offsetX - finger.x, dy = e.offsetY - finger.y;
    if (!finger.way) { if (Math.hypot(dx, dy) < START) return; finger.way = Math.abs(dx) > Math.abs(dy) ? 'y' : 'x'; finger.last = 0; grab(finger.way); }
    const angle = across(state.view, finger.way === 'y' ? dx : dy), dt = Math.max((e.timeStamp - finger.time) / 1000, .004);
    finger.speed += ((angle - finger.last) / dt - finger.speed) * .5; finger.last = angle; finger.time = e.timeStamp; drag(angle);
  };
  canvas.onpointerup = canvas.onpointercancel = e => {
    if (e.pointerId !== finger?.id) return;
    if (finger.side) finger.side.play.release(); else if (finger.way) drop(e.timeStamp - finger.time > 80 ? 0 : finger.speed);
    finger = null; canvas.classList.remove('holding');
  };
  const WAYS = {left: ['y', 1], right: ['y', -1], up: ['x', 1], down: ['x', -1]};
  for (const button of document.querySelectorAll('#arrows button')) button.onclick = () => { onPress(); rollOver(...WAYS[button.dataset.way]); };
  addEventListener('keydown', e => {
    const way = WAYS[{ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down'}[e.key]]; if (!way || finger || e.target.tagName === 'INPUT' || e.target.role === 'radio') return;
    e.preventDefault(); onPress(); rollOver(...way);
  });
}
