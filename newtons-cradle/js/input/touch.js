// Fingers, mouse and arrow keys. A press on a ball pulls it, and a press anywhere else turns the view. Several fingers can pull at once.
import {clamp} from '../config.js';
import {settings, state} from '../state.js';
import {angleAt, onScreen, place} from '../frame.js';
import {balls, hold, letGo} from '../sim/cradle.js';

const canvas = document.getElementById('cradle'), REACH = 30, FURTHEST_TURN = 1.05, KEY_PULL = .42;      // REACH: how near a ball counts as on it, in pixels
const fingers = new Map();        // for each finger, the ball it holds and how far from the middle it took hold, or null to turn the view

function ballAt(x, y) {
  let best = -1, least = 1e9;
  balls.forEach((ball, i) => { const p = onScreen(state.view, place(state.view, i, settings.count, ball.angle)), far = Math.hypot(x - p.x, y - p.y); if (far < Math.max(p.r * 1.2, REACH) && far < least && ball.pull === null) { least = far; best = i; } });
  return best;
}

export function initTouch(onPress) {
  canvas.onpointerdown = e => {
    if (!state.view) return;
    canvas.setPointerCapture(e.pointerId);
    const ball = ballAt(e.offsetX, e.offsetY), near = ball >= 0 ? balls[ball].angle - angleAt(state.view, ball, settings.count, e.offsetX, e.offsetY) : 0;
    fingers.set(e.pointerId, ball >= 0 ? {ball, near} : {x: e.offsetX});
    if (ball >= 0) { hold(ball, balls[ball].angle); canvas.classList.add('holding'); }
    onPress();
  };
  canvas.onpointermove = e => {
    const finger = fingers.get(e.pointerId);
    if (!finger) { if (e.pointerType === 'mouse' && state.view) canvas.classList.toggle('over', ballAt(e.offsetX, e.offsetY) >= 0); return; }
    if (finger.ball >= 0) { if (balls[finger.ball]) hold(finger.ball, angleAt(state.view, finger.ball, settings.count, e.offsetX, e.offsetY) + finger.near); }
    else { state.turn = clamp(state.turn - (e.offsetX - finger.x) / Math.min(canvas.clientWidth, 700) * 2, -FURTHEST_TURN, FURTHEST_TURN); finger.x = e.offsetX; }
  };
  canvas.onpointerup = canvas.onpointercancel = e => {
    const finger = fingers.get(e.pointerId); fingers.delete(e.pointerId);
    if (finger?.ball >= 0) letGo(finger.ball);
    if (![...fingers.values()].some(({ball}) => ball >= 0)) canvas.classList.remove('holding');
  };
  // Left and right arrows pull back the ball at that end for as long as they are held
  const ends = {ArrowLeft: () => [0, -KEY_PULL], ArrowRight: () => [balls.length - 1, KEY_PULL]}, down = new Set();
  const release = key => { if (down.delete(key)) letGo(ends[key]()[0]); };
  addEventListener('keydown', e => { if (e.repeat || !ends[e.key] || e.target.tagName === 'INPUT' || e.target.role === 'radio') return; down.add(e.key); hold(...ends[e.key]()); onPress(); });
  addEventListener('keyup', e => release(e.key));
  addEventListener('blur', () => { for (const key of [...down]) release(key); });
}
