// The Shake button: reads the phone's motion sensors, after asking for them in whatever way this browser needs. shake.js does the rest.
import {isApple, isPhone, wantsStill} from '../device.js';
import {state} from '../state.js';
import {store} from '../storage.js';
import {say} from '../ui/messages.js';
import {buzzing} from './buzz.js';                          // the motor could be taken for a shake
import {felt, forget} from './shake.js';

let listening = false, muted = false, tell = false;
const watchers = [];
export const onShakeChange = f => watchers.push(f);
const changed = () => { for (const f of watchers) f(state.shaking); };

function working() {
  if (state.shaking) return;
  state.shaking = true; changed();
  if (tell) say('Sensors are on. Shake the phone.', 3000);
}
function listen() {
  if (listening) return; listening = true;
  const pull = a => { if (muted || !a || a.x == null || a.y == null) return; if (!buzzing()) felt(a.x, a.y, performance.now()); working(); };
  addEventListener('devicemotion', e => pull(e.accelerationIncludingGravity));
  setTimeout(() => {                   // some Chrome builds keep the older events quiet: try the newer sensor
    if (state.shaking || muted || !window.Accelerometer) return;
    try { const a = new Accelerometer({frequency: 60}); a.onreading = () => pull(a); a.onerror = () => { }; a.start(); } catch { }
  }, 1000);
}

export async function toggleShake() {
  if (state.shaking) { muted = true; state.shaking = false; forget(); store.set('tilt', 0); return changed(); }
  muted = false; tell = true; store.set('tilt', 1);
  const Motion = window.DeviceMotionEvent;
  if (!Motion) return say('This browser has no motion sensors.', 4000);
  // iOS only listens to a request made directly inside the tap, so make it before anything else.
  await Motion.requestPermission?.().catch(() => 'refused');
  listen();                            // some browsers refuse the request yet still send readings, so judge by what arrives
  setTimeout(() => {
    if (state.shaking || muted) return;
    if (!isPhone) return say('No motion sensors here.', 4000);
    if (isApple) return say('Motion access was declined. Close this tab, reopen the page and choose Allow.');
    say('Chrome is not sending motion. Tap the icon left of the address, then Permissions, Motion sensors, Allow, and reload.');
  }, 2400);
}

// Browsers that do not need asking start straight away, unless it was turned off last time
export function initMotion() {
  muted = !store.get('tilt', wantsStill ? 0 : 1);
  if (!muted && window.DeviceMotionEvent) listen();
}
