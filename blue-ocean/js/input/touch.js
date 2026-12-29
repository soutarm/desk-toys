// Fingers, mouse and arrow keys on the water. Several people can play at once.
import {clamp} from '../config.js';
import {state} from '../state.js';
import {W, H} from '../sim/fluid.js';

const canvas = document.getElementById('tank'), {fingers} = state, TOP_SPEED = 260, MOST = 6;
const keys = {};
const whose = e => fingers.find(finger => finger.id === e.pointerId);
const spot = e => [1 + e.offsetX / canvas.clientWidth * W, 1 + (1 - e.offsetY / canvas.clientHeight) * H];

export const arrowPush = () => (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);

export function initTouch(onPress) {
  canvas.onpointerdown = e => {
    onPress(); if (fingers.length >= MOST || whose(e)) return;
    canvas.setPointerCapture(e.pointerId); const [x, y] = spot(e);
    fingers.push({id: e.pointerId, x, y, sx: 0, sy: 0, seen: e.timeStamp, onBoat: !!state.boat && Math.hypot(x - state.boat.x, y - state.boat.y) < 8});
  };
  canvas.onpointermove = e => {
    const finger = whose(e); if (!finger) return;
    const [x, y] = spot(e), t = Math.max((e.timeStamp - finger.seen) / 1000, .004); finger.seen = e.timeStamp;
    finger.sx = clamp((x - finger.x) / t, -TOP_SPEED, TOP_SPEED); finger.sy = clamp((y - finger.y) / t, -TOP_SPEED, TOP_SPEED);
    finger.x = x; finger.y = y;
  };
  canvas.onpointerup = canvas.onpointercancel = e => { const i = fingers.findIndex(finger => finger.id === e.pointerId); if (i >= 0) fingers.splice(i, 1); };
  addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') keys[e.key] = true; });
  addEventListener('keyup', e => { keys[e.key] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
}
