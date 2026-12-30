// Starts everything and runs the loop: work out which way is down, move the wax, draw
import {clamp} from './config.js';
import {screenAngle, wantsStill} from './device.js';
import {settings, state} from './state.js';
import {LAMPS, bottle} from './lamps.js';
import * as wax from './sim/wax.js';
import {canvas, gl} from './render/webgl.js';
import {loadAssets, initRenderer, draw} from './render/renderer.js';
import {initTouch, arrowPush} from './input/touch.js';
import {initMotion, pull} from './input/motion.js';
import {feelShake} from './input/shake.js';
import {initMenus, openSheet, showSheet} from './ui/menus.js';
import {initFullscreen} from './ui/fullscreen.js';
import {initSettings} from './ui/settings.js';
import {initSound} from './ui/sound.js';
import {initBuzz} from './ui/buzz.js';
import {feel} from './input/feel.js';
import {listen} from './sound/listen.js';
import {takeEvents} from './sim/blobs.js';
import {initSensorDetails} from './ui/sensor-details.js';
import {startHint, endHint} from './ui/hint.js';
import {say} from './ui/messages.js';
import {hideLoader} from './ui/loader.js';

const STEP = 1 / 60, MOST_STEPS = 3, BUDGET = 10;        // milliseconds a frame: a phone that cannot keep up runs the wax slower instead of jerking
const WARM_UP = 60;                         // steps
const SETTLES = 5;                          // seconds the wax keeps moving after a touch while it is paused
let width = 0, height = 0, angle = 0, size = 0, lamp = -1;
let last = 0, owed = 0, nudge = 0, running = 1, awake = 0, request = 0, drawn = '', same = 0;

// Keeps up with the window, and with the lamp and blob size chosen. The lamp always stands upright on the screen.
function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight; angle = screenAngle();
  if (w && h && (w !== width || h !== height)) {
    width = w; height = h;
    const sharp = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
  }
  if (lamp !== settings.lamp) {
    lamp = settings.lamp; size = settings.size; wax.fillLamp(bottle(LAMPS[lamp]), settings.amount, size);
    for (let i = 0; i < WARM_UP; i++) wax.step(STEP, 0, -1, 1);         // rounds off the shapes before anyone sees them
  } else if (size !== settings.size) { size = settings.size; wax.resize(bottle(LAMPS[lamp]), size); }
}

function down(dt) {                         // which way the wax is pulled, in g, in screen directions
  nudge += (arrowPush() * .8 - nudge) * Math.min(1, dt * 5);
  if (!state.tilting) return [nudge, -1];
  const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [pull.x * c - pull.y * s + nudge, pull.x * s + pull.y * c];
}

function frame(now) {
  request = requestAnimationFrame(frame);
  if (gl.isContextLost()) return;
  const dt = clamp((now - last) / 1000, 0, .1); last = now;
  fit(); if (!width) return;

  const {gravity, fingers} = state;
  [gravity.x, gravity.y] = down(dt);
  if (state.tilting) { const hard = feelShake(dt, gravity.x, gravity.y); if (hard) wax.shake(hard); }
  for (const finger of fingers) finger.glow += ((finger.on ? 1 : 0) - finger.glow) * Math.min(1, dt * 6);

  awake = fingers.some(({on}) => on) || Math.abs(nudge) > .05 ? SETTLES : awake - dt;
  running += ((state.flowing || state.tilting || awake > 0 ? 1 : 0) - running) * Math.min(1, dt * 2);
  owed = Math.min(owed + dt, STEP * MOST_STEPS);
  const began = performance.now();
  for (; owed >= STEP * .98 && performance.now() - began < BUDGET; owed -= STEP) {
    wax.setAmount(settings.amount);
    if (running < .01) continue;
    for (const finger of fingers) if (finger.on) { wax.touch(STEP, finger.x, finger.y, finger.sx, finger.sy); finger.sx *= .8; finger.sy *= .8; }
    wax.step(STEP * running, gravity.x, gravity.y, settings.heat);
  }
  const events = takeEvents(); feel(dt, events); listen(events);
  // a paused lamp is not drawn again once everything has come to rest, which saves the battery
  const looks = [canvas.width, canvas.height, wax.count, JSON.stringify(settings)].join(); same = looks === drawn ? same + dt : 0; drawn = looks;
  if (running < .01 && same > 1 && fingers.every(({glow}) => glow < .01)) return;
  draw(now / 1000);
}

// Nothing runs while the page is out of sight, and time does not jump when it comes back
function watch() {
  cancelAnimationFrame(request); request = 0; drawn = '';
  if (!document.hidden) { last = performance.now(); request = requestAnimationFrame(frame); }
}

async function start() {
  state.flowing = !wantsStill; running = state.flowing ? 1 : 0; angle = screenAngle();
  initMenus(); initFullscreen(); initSettings(); initSound(); initBuzz(); initSensorDetails();
  initTouch(() => { endHint(); if (openSheet()) showSheet(); });        // touching the lamp puts any menu away
  if (!gl) { hideLoader(); return say('This browser cannot draw the lamp because WebGL 2 is off.', 60000); }
  initMotion();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { initRenderer(); drawn = ''; });
  try { await loadAssets(); }
  catch { hideLoader(); return say('Some of the lamp did not load. Check your connection, then reload the page.', 60000); }
  initRenderer(); last = performance.now(); frame(last); hideLoader(); startHint();
  document.addEventListener('visibilitychange', watch); watch();
}
start();
