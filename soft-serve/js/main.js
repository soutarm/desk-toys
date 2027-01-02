// Starts everything and runs the loop: move the machine, pour, then draw
import {clamp} from './config.js';
import {settings, state} from './state.js';
import {lookAt, perPixel} from './frame.js';
import {spread} from './sim/place.js';
import {mess, step} from './sim/machine.js';
import {sway} from './sim/shake.js';
import {bringBack, keepCream} from './keep.js';
import {wipe} from './sim/cream.js';
import {clear} from './sim/toppings.js';
import {note, takeEvents} from './sim/events.js';
import {canvas, gl} from './render/webgl.js';
import {loadAssets, initRenderer, draw} from './render/renderer.js';
import {initTouch} from './input/touch.js';
import {initMotion} from './input/motion.js';
import {buzz} from './input/buzz.js';
import {$, initMenus, openSheet, showSheet, wake} from './ui/menus.js';
import {initFullscreen} from './ui/fullscreen.js';
import {initSettings} from './ui/settings.js';
import {initSound} from './ui/sound.js';
import {listen} from './sound/listen.js';
import {did, startHint} from './ui/hint.js';
import {say} from './ui/messages.js';
import {hideLoader} from './ui/loader.js';

let last = 0, drawn = '', request = 0, wasBusy = false;

function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false;
  const sharp = Math.min(devicePixelRatio || 1, 2), wide = Math.round(w * sharp), high = Math.round(h * sharp);
  if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; drawn = ''; }
  state.view = lookAt(w, h, sway); spread(w / 2 * perPixel(state.view)); return true;
}
function frame(now) {
  request = requestAnimationFrame(frame);
  if (gl.isContextLost()) return;
  const dt = clamp((now - last) / 1000, .001, .05); last = now;
  if (!fit()) return;
  const busy = step(dt), events = takeEvents(); if (events.length) buzz(events); listen(events);
  if (events.some(({kind}) => kind === 'dock')) did('swipe'); else if (events.some(({kind}) => kind === 'pull')) did('pour');
  if (wasBusy && !busy) keepCream(); wasBusy = busy;
  // nothing is drawn while nothing moves, which saves the battery
  const looks = [settings.look, settings.scoop, settings.hue].join(); if (!busy && !mess.melting && looks === drawn) return;
  draw(state.view); drawn = busy ? '' : looks;
}

// Nothing runs while the page is out of sight, and time does not jump when it comes back
function watch() {
  cancelAnimationFrame(request); request = 0;
  if (!document.hidden) { last = performance.now(); request = requestAnimationFrame(frame); }
}

async function start() {
  initMenus(); $('wipe').onclick = () => { wipe(); clear(); note('roll', 1, 0); drawn = ''; keepCream(); wake(); }; initFullscreen(); initSettings(); initSound();
  initTouch(() => { if (openSheet()) showSheet(); });                  // touching the machine puts any menu away
  if (!gl) { hideLoader(); return say('This browser cannot draw the machine because WebGL 2 is off.', 60000); }
  initMotion();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { initRenderer(); drawn = ''; });
  try { await loadAssets(); }
  catch { hideLoader(); return say('Some of the machine did not load. Check your connection, then reload the page.', 60000); }
  bringBack(); addEventListener('pagehide', keepCream); initRenderer(); last = performance.now(); frame(last); hideLoader(); startHint();
  document.addEventListener('visibilitychange', watch); watch();
}
start();
