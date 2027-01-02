// Fingers and mouse, as many as there are. On a lever they pour. On the bowl, the jar or a cherry they pick it up. On the ice cream, or in the way of it, they push it about. Anywhere else they move the belt.
import {state} from '../state.js';
import {onScreen, perPixel, ray} from '../frame.js';
import {gripAt} from '../render/parts.js';
import {belt, drag, drop, grab, push} from '../sim/belt.js';
import {cream, fingers, inAir} from '../sim/cream.js';
import * as levers from '../sim/levers.js';
import {EDGE} from '../sim/place.js';
import {flowing} from '../sim/pour.js';
import * as toppings from '../sim/toppings.js';

const canvas = document.getElementById('machine'), START = 8, NEAR = .36, LEAST = 36, TAP = 260;         // START: pixels before a swipe counts. NEAR and LEAST: how close to a knob counts as on it, in the machine's own size and in pixels. TAP: milliseconds
const pulling = new Map();                               // for each finger on a lever, which, and where and when it began
let sliding = null;                                      // the one finger moving the belt: {id, x, last, time, speed, going}

// The lever under a finger. Each can be caught where it stands now, or anywhere along its way down.
function leverAt(x, y) {
  let best = Math.max(LEAST, NEAR / perPixel(state.view)), found = -1;
  levers.PLACES.forEach((_, i) => { for (const at of [levers.levers[i].at, 0, .4]) { const [a, b] = onScreen(state.view, gripAt(i, at)), d = Math.hypot(x - a, y - b); if (d < best) { best = d; found = i; } } }); return found;
}
function onCream([ox, oy, oz], [ux, uy, uz]) { for (let i = 0; i < cream.n; i++) { const x = cream.at[i * 3] + belt.at - ox, y = cream.at[i * 3 + 1] - oy, z = cream.at[i * 3 + 2] - oz, t = x * ux + y * uy + z * uz; if (x * x + y * y + z * z - t * t < .03) return true; } return false; }
// How high up a press is, where the cones stand
const heightAt = ([at, way]) => at[1] - way[1] * at[2] / way[2];
const line = e => { const [at, way] = ray(state.view, e.offsetX, e.offsetY); return {from: [at[0] - belt.at, at[1], at[2]], way}; };

export function initTouch(onPress) {
  // Holding a finger still would make the phone give a long press buzz of its own
  canvas.addEventListener('touchstart', e => e.preventDefault(), {passive: false}); canvas.oncontextmenu = e => e.preventDefault();
  canvas.onpointerdown = e => {
    if (!state.view || e.button) return;
    onPress(); const id = e.pointerId, i = leverAt(e.offsetX, e.offsetY); canvas.setPointerCapture(id);
    if (i >= 0) { pulling.set(id, {i, y: e.offsetY, time: e.timeStamp, far: 0}); levers.press(i, id); canvas.classList.add('holding'); return; }
    const sight = ray(state.view, e.offsetX, e.offsetY);
    if (toppings.take(id, sight, belt.at, LEAST * .8 * perPixel(state.view))) { canvas.classList.add('holding'); return; }
    if (onCream(...sight) || (flowing() || inAir()) && heightAt(sight) > EDGE - .1) { fingers.set(id, {...line(e), x: e.offsetX, y: e.offsetY, moved: [0, 0, 0], pressed: true}); canvas.classList.add('holding'); return; }
    if (!sliding) sliding = {id, x: e.offsetX, last: e.offsetX, time: e.timeStamp, speed: 0};
  };
  canvas.onpointermove = e => {
    const lever = pulling.get(e.pointerId), finger = fingers.get(e.pointerId), size = state.view && perPixel(state.view);
    if (lever) { const far = e.offsetY - lever.y; lever.far = Math.max(lever.far, Math.abs(far)); levers.pull(far * size * .55, e.pointerId); return; }
    if (finger) { const {right, up} = state.view, dx = (e.offsetX - finger.x) * size, dy = -(e.offsetY - finger.y) * size; finger.x = e.offsetX; finger.y = e.offsetY; finger.moved = finger.moved.map((v, i) => v + right[i] * dx + up[i] * dy); Object.assign(finger, line(e)); return; }
    if (toppings.holds(e.pointerId)) return toppings.carry(e.pointerId, ray(state.view, e.offsetX, e.offsetY), belt.at);
    if (e.pointerId !== sliding?.id) return;
    if (!sliding.going) { if (Math.abs(e.offsetX - sliding.x) < START) return; sliding.going = true; sliding.x = e.offsetX; grab(); }
    const dt = Math.max((e.timeStamp - sliding.time) / 1000, .004); sliding.speed += ((e.offsetX - sliding.last) * size / dt - sliding.speed) * .5; sliding.last = e.offsetX; sliding.time = e.timeStamp; drag((e.offsetX - sliding.x) * size);
  };
  canvas.onpointerup = canvas.onpointercancel = e => {
    const lever = pulling.get(e.pointerId);
    if (lever) { pulling.delete(e.pointerId); levers.release(e.pointerId); if (e.type === 'pointerup' && e.timeStamp - lever.time < TAP && lever.far < 12) levers.stay(lever.i); }
    else if (fingers.delete(e.pointerId)) { /* nothing more to do */ }
    else if (toppings.holds(e.pointerId)) toppings.letGo(e.pointerId);
    else if (e.pointerId === sliding?.id) { if (sliding.going) drop(e.timeStamp - sliding.time > 80 ? 0 : sliding.speed, flowing() > 0); sliding = null; }
    if (!pulling.size && !fingers.size) canvas.classList.remove('holding');
  };
  const slide = way => { onPress(); if (!belt.dragging) push(way); };
  for (const button of document.querySelectorAll('#arrows button')) button.onclick = () => slide(button.dataset.way === 'left' ? -1 : 1);
  const keys = {1: 0, 2: 1, 3: 2};
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.tagName === 'INPUT' || e.target.role === 'radio') return;               // the browser's own shortcuts, and things in Settings
    if (e.key in keys) { if (!e.repeat) { onPress(); levers.press(keys[e.key], 'key' + e.key); } return; }
    const way = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (way && !e.repeat) { e.preventDefault(); slide(way); }
  });
  addEventListener('keyup', e => { if (e.key in keys) levers.release('key' + e.key); });
  // Buttons that only the keyboard and screen readers find
  const buttons = [...document.querySelectorAll('#levers button')];
  buttons.forEach((button, i) => { button.onclick = () => { levers.stay(i); button.setAttribute('aria-pressed', levers.isHeld(i)); }; });
  const [cherry, shake] = document.querySelectorAll('#toppings button'); cherry.onclick = () => toppings.dropCherry(belt.at); shake.onclick = () => toppings.shakeOver();
  const letGo = () => { toppings.letGoAll(); levers.releaseAll(); pulling.clear(); fingers.clear(); canvas.classList.remove('holding'); for (const button of buttons) button.setAttribute('aria-pressed', false); };
  addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo);              // nobody is holding anything any more
}
