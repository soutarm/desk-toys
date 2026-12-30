// Reads the phone's motion sensors, after asking for them in whatever way this browser needs. light.js moves the light with them,
// when Tilt light is on. shake.js listens for a shake, which clears the sand, whether it is on or not.
import {isApple, isPhone, wantsStill} from '../device.js';
import {state} from '../state.js';
import {store} from '../storage.js';
import {say} from '../ui/messages.js';
import {leaned, turned} from './light.js';
import {feelShake} from './shake.js';
import {buzzing} from './buzz.js';                   // the motor could be taken for a shake

let onShake = () => { }, felt = false, listening = false, muted = false, tell = false;
const watchers = [];
export const onTiltChange = f => watchers.push(f);
const changed = () => { for (const f of watchers) f(state.tilting); };

function working() {
  if (state.tilting) return;
  state.tilting = true; changed();
  if (tell) say('Sensors are on. Tilt the phone to move the light.', 3000);
}
function listen() {
  if (listening) return; listening = true;
  addEventListener('deviceorientation', e => { if (muted || e.beta == null || e.gamma == null) return; turned(e.alpha, e.beta, e.gamma, performance.now()); working(); });
  const pull = a => {
    if (!a || a.x == null || a.y == null) return;
    const time = performance.now(); felt = true; if (!buzzing() && feelShake(a.x / 9.81, a.y / 9.81, (a.z || 0) / 9.81, time)) onShake();
    if (!muted) { leaned(a.x, a.y, a.z || 0, time); working(); }
  };
  addEventListener('devicemotion', e => pull(e.accelerationIncludingGravity));
  setTimeout(() => {                   // some Chrome builds keep the older events quiet: try the newer sensor
    if (felt || !window.Accelerometer) return;
    try { const a = new Accelerometer({frequency: 60}); a.onreading = () => pull(a); a.onerror = () => { }; a.start(); } catch { }
  }, 1000);
}

export async function toggleTilt() {
  if (state.tilting) { muted = true; state.tilting = false; store.set('tilt', 0); return changed(); }
  muted = false; tell = true; store.set('tilt', 1);
  const Motion = window.DeviceMotionEvent, Orientation = window.DeviceOrientationEvent;
  if (!Motion && !Orientation) return say('This browser has no motion sensors.', 4000);
  // iOS only listens to a request made directly inside the tap, so make it before anything else.
  const asked = [Motion, Orientation].filter(kind => kind?.requestPermission).map(kind => kind.requestPermission().catch(() => 'refused'));
  await Promise.all(asked);
  listen();                            // some browsers refuse the request yet still send readings, so judge by what arrives
  setTimeout(() => {
    if (state.tilting || muted) return;
    if (!isPhone) return say('No motion sensors here.', 4000);
    if (isApple) return say('Motion access was declined. Close this tab, reopen the page and choose Allow.');
    say('Chrome is not sending motion. Tap the icon left of the address, then Permissions, Motion sensors, Allow, and reload.');
  }, 2400);
}

// Browsers that do not need asking start straight away. The light stays put if it was turned off last time.
export function initMotion(shaken) {
  onShake = shaken;
  muted = !store.get('tilt', wantsStill ? 0 : 1);
  if ((window.DeviceMotionEvent || window.DeviceOrientationEvent)) listen();
}
