// Fingers, mouse and arrow keys on the water
import {clamp} from '../config.js';
import {state} from '../state.js';
import {W, H} from '../sim/fluid.js';

const canvas = document.getElementById('tank'), {finger} = state, TOP_SPEED = 260;
const keys = {};
let seen = 0;
const spot = e => [1 + e.offsetX / canvas.clientWidth * W, 1 + (1 - e.offsetY / canvas.clientHeight) * H];

export const arrowPush = () => (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);

export function initTouch(onPress) {
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId); [finger.x, finger.y] = spot(e); finger.sx = finger.sy = 0; finger.on = true; seen = e.timeStamp;
    finger.onBoat = !!state.boat && Math.hypot(finger.x - state.boat.x, finger.y - state.boat.y) < 6;
    onPress();
  };
  canvas.onpointermove = e => {
    if (!finger.on) return;
    const [x, y] = spot(e), t = Math.max((e.timeStamp - seen) / 1000, .004); seen = e.timeStamp;
    finger.sx = clamp((x - finger.x) / t, -TOP_SPEED, TOP_SPEED); finger.sy = clamp((y - finger.y) / t, -TOP_SPEED, TOP_SPEED);
    finger.x = x; finger.y = y;
  };
  canvas.onpointerup = canvas.onpointercancel = () => { finger.on = false; };
  addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') keys[e.key] = true; });
  addEventListener('keyup', e => { keys[e.key] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
}
