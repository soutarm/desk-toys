// Tilt: reads the phone's motion sensors, after asking for them in whatever way this browser needs
import {clamp} from '../config.js';
import {isApple, isPhone} from '../device.js';
import {state} from '../state.js';
import {store} from '../storage.js';
import {say} from '../ui/messages.js';
import {leaned, turned} from './light.js';

// Pull on the balls in the device's own axes (x right, y to the top of the phone), in g
export const pull = {x: 0, y: -1};
export const readings = {heard: 0, empty: 0, asked: 'not asked', error: ''};      // for the sensor details

const down = {x: 0, y: 0, z: 0, known: false};      // a second opinion on which way is down
let sign = isApple ? 1 : -1, vote = 0;              // iOS reports acceleration with the opposite sign
let lastMotion = 0, listening = false, muted = false;
const RADIANS = Math.PI / 180;
const watchers = [];
export const onTiltChange = f => watchers.push(f);
const changed = () => { for (const f of watchers) f(state.tilting); };

function onOrientation(e) {                         // used to settle the sign, and on its own where there is no motion
  if (muted || e.beta == null || e.gamma == null) return;
  turned(e.alpha, e.beta, e.gamma, performance.now());
  const b = e.beta * RADIANS, c = e.gamma * RADIANS;
  down.x = Math.cos(b) * Math.sin(c); down.y = -Math.sin(b); down.z = -Math.cos(b) * Math.cos(c); down.known = true;
  if (performance.now() - lastMotion > 500) { pull.x = down.x; pull.y = down.y; working(); }
}
export function onMotion(e) {
  const a = e.accelerationIncludingGravity;
  if (muted || !a || a.x == null || a.y == null) return;
  lastMotion = performance.now();
  if (down.known) {
    vote = clamp(vote + Math.sign(a.x * down.x + a.y * down.y + (a.z || 0) * down.z), -20, 20);
    if (Math.abs(vote) > 10) sign = Math.sign(vote);
  }
  leaned(a.x, a.y, a.z || 0, lastMotion);
  let x = sign * a.x / 9.81, y = sign * a.y / 9.81;
  const m = Math.hypot(x, y); if (m > 2.6) { x *= 2.6 / m; y *= 2.6 / m; }
  const f = 1 - Math.exp(-(e.interval > 1 ? e.interval / 1000 : e.interval || .016) / .035);
  pull.x += (x - pull.x) * f; pull.y += (y - pull.y) * f;
  working();
}
function working() {
  if (state.tilting) return;
  state.tilting = true; changed();
  say('Sensors are on. Tilt, turn or shake.', 3000);
  stayAwake();
}
let awake = null;                                    // keeps the screen on while tilt is on
async function stayAwake() { try { const lock = await navigator.wakeLock.request('screen'); if (awake || !state.tilting) lock.release(); else { awake = lock; lock.onrelease = () => { awake = null; }; } } catch { } }

function listen() {
  if (listening) return; listening = true;
  addEventListener('devicemotion', e => { readings.heard++; if (e.accelerationIncludingGravity?.x == null) readings.empty++; onMotion(e); });
  addEventListener('deviceorientation', e => { if (e.beta != null) readings.heard++; onOrientation(e); });
  setTimeout(() => {                   // some Chrome builds keep the older events quiet: try the newer sensor
    if (readings.heard > readings.empty || !window.Accelerometer) return;
    try {
      const a = new Accelerometer({frequency: 60});
      a.onreading = () => { readings.heard++; onMotion({accelerationIncludingGravity: a, interval: 16}); };
      a.onerror = e => { readings.error = e.error.name; };
      a.start();
    } catch (e) { readings.error = e.name; }
  }, 1000);
}

// The Tilt button
export async function toggleTilt() {
  if (state.tilting) {
    muted = true; state.tilting = false; store.set('tilt', 0); changed();
    awake?.release(); return say('Tilt is off.', 2000);
  }
  muted = false; store.set('tilt', 1);
  const Motion = window.DeviceMotionEvent, Orientation = window.DeviceOrientationEvent;
  if (!Motion) { readings.asked = 'no motion support'; return say('This browser has no motion sensors. Drag a ball instead.'); }
  // iOS only listens to a request made directly inside the tap, so make it before anything else.
  let request = null;
  if (Motion.requestPermission) {
    request = Motion.requestPermission().catch(e => 'refused: ' + e.name);
    if (Orientation && Orientation.requestPermission) Orientation.requestPermission().catch(() => { });
  }
  say('Starting sensors...');
  const answer = request && await request;
  if (answer) readings.asked = answer;
  // Chrome can refuse the request yet still send readings, so listen regardless and judge by what arrives.
  listen();
  setTimeout(() => {
    if (state.tilting) return;
    if (!isPhone) return say('No motion sensors here. Drag a ball instead.');
    if (isApple) return say('Motion access was declined. Close this tab, reopen the page and choose Allow.');
    say('Chrome is not sending motion. Tap the icon left of the address, then Permissions, Motion sensors, Allow, and reload.');
  }, 2400);
}

// Browsers that do not need asking start straight away, unless tilt was turned off last time
export function initMotion() {
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.tilting) stayAwake(); });
  muted = !store.get('tilt', 1);
  if (window.DeviceMotionEvent && !muted) listen();
}
