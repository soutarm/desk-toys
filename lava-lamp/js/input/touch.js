// Fingers, mouse and arrow keys on the lamp
import {clamp} from '../config.js';
import {settings, state} from '../state.js';
import {LAMPS} from '../lamps.js';
import {layOut} from '../layout.js';
import {W, H} from '../sim/wax.js';

const canvas = document.getElementById('lamp'), {finger} = state, TOP_SPEED = 80;
const keys = {};
let seen = 0;
function spot(e) {                // where a press is in the glass, in the simulation's units
  const {glass} = layOut(canvas.clientWidth, canvas.clientHeight, LAMPS[settings.lamp]);
  return [(e.offsetX - glass.left) / glass.width * W, (1 - (e.offsetY - glass.top) / glass.height) * H];
}

export const arrowPush = () => (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);

export function initTouch(onPress) {
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId); [finger.x, finger.y] = spot(e); finger.sx = finger.sy = 0; finger.on = true; seen = e.timeStamp;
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
