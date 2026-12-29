// Fingers, mouse and arrow keys on the lamp. Several people can play at once.
import {clamp} from '../config.js';
import {settings, state} from '../state.js';
import {LAMPS} from '../lamps.js';
import {layOut} from '../layout.js';
import {W, H} from '../sim/wax.js';

const canvas = document.getElementById('lamp'), {fingers} = state, TOP_SPEED = 80;
const keys = {};
const whose = e => fingers.find(finger => finger.on && finger.id === e.pointerId);
function spot(e) {                // where a press is in the glass, in the simulation's units
  const {glass} = layOut(canvas.clientWidth, canvas.clientHeight, LAMPS[settings.lamp]);
  return [(e.offsetX - glass.left) / glass.width * W, (1 - (e.offsetY - glass.top) / glass.height) * H];
}

export const arrowPush = () => (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);

export function initTouch(onPress) {
  canvas.onpointerdown = e => {
    onPress(); const finger = fingers.filter(({on}) => !on).sort((a, b) => a.glow - b.glow)[0]; if (!finger) return;       // the one whose light has faded most
    canvas.setPointerCapture(e.pointerId); const [x, y] = spot(e); Object.assign(finger, {id: e.pointerId, on: true, x, y, sx: 0, sy: 0, seen: e.timeStamp});
  };
  canvas.onpointermove = e => {
    const finger = whose(e); if (!finger) return;
    const [x, y] = spot(e), t = Math.max((e.timeStamp - finger.seen) / 1000, .004); finger.seen = e.timeStamp;
    finger.sx = clamp((x - finger.x) / t, -TOP_SPEED, TOP_SPEED); finger.sy = clamp((y - finger.y) / t, -TOP_SPEED, TOP_SPEED);
    finger.x = x; finger.y = y;
  };
  canvas.onpointerup = canvas.onpointercancel = e => { const finger = whose(e); if (finger) finger.on = false; };
  addEventListener('keydown', e => { if (e.target.tagName !== 'INPUT') keys[e.key] = true; });
  addEventListener('keyup', e => { keys[e.key] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
}
