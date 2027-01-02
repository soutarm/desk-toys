// Starts everything and runs the loop: work out which way is down, move the liquid and toys, draw
import {GRAVITY, unwind} from './config.js';
import {canRock, screenAngle} from './device.js';
import {settings, state} from './state.js';
import * as fluid from './sim/fluid.js';
import {bubbles, aerate, moveBubbles} from './sim/bubbles.js';
import {rock, settle} from './sim/rocking.js';
import {sail} from './toys/boat.js';
import {swim} from './toys/fish.js';
import {fly} from './toys/plane.js';
import {bump} from './toys/bumps.js';
import {canvas, gl} from './render/webgl.js';
import {loadAssets, initRenderer, resizeRenderer, loadTheRest, draw} from './render/renderer.js';
import {initTouch, arrowPush} from './input/touch.js';
import {initMotion, pull} from './input/motion.js';
import {initCamera} from './input/camera.js';
import {initMenus, openSheet, showSheet} from './ui/menus.js';
import {initFullscreen} from './ui/fullscreen.js';
import {initSettings} from './ui/settings.js';
import {initSound} from './ui/sound.js';
import {feel} from './input/feel.js';
import {listen} from './sound/listen.js';
import {initToyPicker} from './ui/toy-picker.js';
import {startHint, endHint, moveHint} from './ui/hint.js';
import {say} from './ui/messages.js';
import {hideLoader} from './ui/loader.js';

let width = 0, height = 0, angle = screenAngle();
let last = 0, cost = 4;             // cost: milliseconds a frame takes to work out, smoothed

// The toys and bubbles follow the liquid when the tank changes
function carryAll(carry, quarter = 0) {
  const {boat, fish} = state;
  for (const thing of [...bubbles, ...fish, ...(boat ? [boat] : [])]) carry(thing);
  state.roll += quarter * Math.PI / 2; if (boat) boat.a += quarter * Math.PI / 2;
}

// Keeps up with the window: its size, its shape, and which way round the phone is
function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight, a = screenAngle();
  if (!w || !h || (w === width && h === height && a === angle)) return;
  const first = !width, quarter = first ? 0 : Math.round((a - angle + 360) / 90) % 4;
  width = w; height = h; angle = a;
  const sharp = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
  if (first) return fluid.fillTank(w, h, settings.fill);          // the renderer is not ready yet
  carryAll(fluid.reshape(w, h, quarter), quarter); resizeRenderer();
}

function down(dt) {                 // the pull on the liquid in g, in screen directions
  if (!state.tilting) return rock(dt, arrowPush());
  const a = angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  return [pull.x * c - pull.y * s, pull.x * s + pull.y * c];
}

function frame(now) {
  requestAnimationFrame(frame);
  if (gl.isContextLost()) return;
  const dt = Math.min((now - last) / 1000 || .016, .034); last = now;
  if (settings.quality !== fluid.quality && width && now > settings.qualityChanged + 250) { carryAll(fluid.refine(width, height)); resizeRenderer(); }
  fit(); if (!width) return;

  const [x, y] = down(dt), {gravity, fingers} = state, {R} = fluid;
  gravity.x = x * GRAVITY; gravity.y = y * GRAVITY;
  settle(dt, x, y);

  fluid.setFill(settings.fill, gravity.x * R, gravity.y * R);
  for (const finger of fingers) if (!finger.onBoat) { fluid.stir(finger.x, finger.y, finger.sx, finger.sy); finger.sx *= .8; finger.sy *= .8; }

  const began = performance.now(), steps = Math.max(1, Math.ceil(dt * 100 * R)), h = dt / steps;
  for (let i = 0; i < steps; i++) { fluid.step(h, gravity.x * R, gravity.y * R); aerate(h, Math.hypot(gravity.x, gravity.y) * R); }
  moveBubbles(dt, gravity.x, gravity.y);
  if (Math.hypot(x, y) > .15) state.roll += unwind(Math.atan2(x, -y) - state.roll) * Math.min(1, dt * 4);
  if (state.boat) sail(dt, gravity.x, gravity.y);
  if (canRock) fly(dt);
  swim(dt); const hits = bump(dt);
  cost += (performance.now() - began - cost) * .05; fluid.tune(cost);

  moveHint(); feel(dt, hits); listen(dt, hits);
  draw(now / 1000);
}

async function start() {
  state.rocking = canRock;
  initMenus(); initFullscreen(); initSettings(); initSound();
  initTouch(() => { endHint(); if (openSheet()) showSheet(); });        // touching the water puts any menu away
  initMotion(); initCamera();
  if (!gl) { hideLoader(); return say('This browser cannot draw the liquid because WebGL 2 is off.'); }
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { initRenderer(); resizeRenderer(); });
  fit(); initToyPicker();                                   // the tank and what is in it, so that only the pictures it needs are waited for
  try { await loadAssets(); }
  catch { hideLoader(); return say('Some of the toy did not load. Check your connection, then reload the page.', 60000); }
  initRenderer(); resizeRenderer();
  // painting the scenery takes a moment, so do it before the turned page is first seen, not after
  addEventListener('desk-turn', e => { if (gl.isContextLost()) return; e.preventDefault(); fit(); draw(performance.now() / 1000); document.getElementById('controls').animate([{opacity: 0}, {opacity: 1}], 250); });
  frame(performance.now()); hideLoader(); startHint(); loadTheRest();
}
start();
