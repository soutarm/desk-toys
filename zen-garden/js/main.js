// Starts everything and runs the loop: the finger or the gardener moves a tool, the sand settles, and it is drawn
import {clamp} from './config.js';
import {isPhone, screenAngle} from './device.js';
import {settings, state} from './state.js';
import {store} from './storage.js';
import {W, H, layFresh, reshape, settle} from './sim/sand.js';
import {rocks, setCount, layOut, follow} from './sim/rocks.js';
import {hand, hands, hold} from './sim/hand.js';
import {TOOLS} from './sim/tools.js';
import {blow, shakeFlat, startBreeze, stopBreeze} from './sim/breeze.js';
import {garden, rakeAhead, letGo, smoothFirst, gardenReshaped} from './auto/gardener.js';
import {canvas, gl} from './render/webgl.js';
import {loadAssets, initRenderer, draw} from './render/renderer.js';
import {initTouch, play, letGoOfAll} from './input/touch.js';
import {follow as followPhone} from './input/light.js';
import {initMotion} from './input/motion.js';
import {initMenus, openSheet, showSheet} from './ui/menus.js';
import {initFullscreen} from './ui/fullscreen.js';
import {initSettings, saveRocks} from './ui/settings.js';
import {initSound} from './ui/sound.js';
import {initBuzz} from './ui/buzz.js';
import {feel} from './input/feel.js';
import {listen} from './sound/listen.js';
import {initToolPicker} from './ui/tool-picker.js';
import {endLoading} from './ui/loader.js';
import {startHint, endHint} from './ui/hint.js';
import {say} from './ui/messages.js';

const FINEST = 4, MOST_CELLS = 520000;      // cells to a unit, and in all: a phone has about 350,000
const LEFT = 2;                             // strokes of the first pattern still to come on opening
const PUT_AWAY = 1.4;                       // seconds a tool stays in view after it is let go
let width = 0, height = 0, angle = 0, last = 0, request = 0, ready = false, shown = false;

const cellsFor = (w, h) => Math.min(FINEST, Math.sqrt(MOST_CELLS / (w * h)));
const scaleFor = short => short <= 390 ? Math.max(short / 100, 3) : 3.9 * Math.sqrt(short / 390);       // a bigger screen shows bigger things and more of them

async function layGarden(places) {
  ready = false;
  const w = width / state.scale, h = height / state.scale;
  stopBreeze(); layFresh(w, h, cellsFor(w, h)); rocks.length = 0;
  const count = +document.getElementById('rocks').value;
  if (places) layOut(places.slice(0, count));
  setCount(count); saveRocks();
  await rakeAhead(state.auto ? LEFT : 0, settings.tool);
  ready = true;
}

// A bigger window: the same rocks in new sand, raked all the way to the edges
async function rakeAfresh(moved, w, h) {
  ready = false; layFresh(w, h, cellsFor(w, h)); follow(moved, 0); draw();
  await rakeAhead(LEFT, settings.tool); ready = true;
}

// On a phone the garden is always as big as the whole screen, and the browser's own bars cover part of it.
// Going full screen then shows sand that was there all along, and the bars can come and go without disturbing it.
function roomFor(w, h) {
  const long = Math.max(screen.width, screen.height), short = Math.min(screen.width, screen.height), [sw, sh] = w > h ? [long, short] : [short, long];
  if (!isPhone || w < sw * .75 || h < sh * .6) return [w, h];            // a computer, or sharing the screen with another app
  return [Math.max(w, sw), Math.max(h, sh)];
}

// Keeps up with the window: its size, its shape, and which way round the phone is
function fit() {
  const [w, h] = roomFor(innerWidth, innerHeight), a = screenAngle();
  if (!w || !h || (w === width && h === height && a === angle)) return;
  const first = !width, flipped = isPhone && a === angle && w > h !== width > height;
  const quarter = first ? 0 : flipped ? 3 : Math.round((angle - a + 360) / 90) % 4;       // the sand stays where it is in the phone
  const grew = !quarter && (w > width || h > height) || quarter && (w > height || h > width);
  width = w; height = h; angle = a;
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  const sharp = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * sharp); canvas.height = Math.round(h * sharp);
  state.scale = scaleFor(Math.min(w, h));
  if (first) return layGarden(store.getPlaces('places', 5));
  letGoOfAll(); gardenReshaped(grew); for (const each of hands) each.seen = 0;
  const nw = w / state.scale, nh = h / state.scale;
  const moved = reshape(nw, nh, cellsFor(nw, nh), quarter);
  if (grew && state.auto && !state.drawn) rakeAfresh(moved, nw, nh); else follow(moved, quarter);
}

function putAway(dt, gardening) {            // tools that nobody has: lift them and let them fade. The gardener has the first one.
  for (const each of hands) {
    if (each.busy) { each.idle = 0; continue; }
    if (gardening && each === hand) continue;
    each.idle += dt; each.lift = Math.min(1, each.lift + dt * 3);
    if (each.idle > PUT_AWAY) each.seen = Math.max(0, each.seen - dt * 2);
  }
}

function frame(now) {
  request = requestAnimationFrame(frame);
  if (gl.isContextLost()) return;
  const dt = clamp((now - last) / 1000, 0, .05); last = now;
  if (ready || !width) fit();
  if (!ready) return;
  if (state.busy) play(dt);
  const gardening = !state.busy && state.auto && (state.quiet -= dt) <= 0;
  if (gardening) garden(dt, settings.speed, settings.tool);
  putAway(dt, gardening);
  if (blow(dt)) state.drawn = false;
  settle(); settle();
  feel(dt); listen(dt); followPhone(dt, state.tilting); draw();
  if (!shown) { shown = true; endLoading(); startHint(); }
}

// Nothing runs while the page is out of sight, and time does not jump when it comes back
function watch() {
  cancelAnimationFrame(request); request = 0;
  if (!document.hidden) { last = performance.now(); request = requestAnimationFrame(frame); }
}

function shaken() {                          // the sand falls flat, and lies there a moment before auto rakes it again
  if (!ready) return;
  endHint(); letGo(); smoothFirst(); shakeFlat(); state.quiet = Math.max(state.quiet, 6);
}
function takeOver() {                        // someone has touched the garden: put menus away and take the tool from the gardener
  letGo(); endHint(); if (openSheet()) showSheet();
}
function showTool(tool) {                    // the chosen tool waits over the middle of the garden for a moment
  letGo(); state.quiet = 6; hand.idle = 0;
  hold(tool, W / 2, H * .36, TOOLS[tool].lean || Math.PI / 2); hand.lift = 1; hand.seen = 1;
}

function fail(why) { endLoading(); say(why, 3600000); }

async function start() {
  angle = screenAngle();
  initMenus(); initFullscreen(); initSettings(() => { if (ready) layGarden(); });
  initToolPicker(showTool, () => { letGo(); smoothFirst(); startBreeze(); showSheet(); });
  initTouch(takeOver, saveRocks); initSound(); initBuzz(); initMotion(shaken);
  if (!gl) return fail('This browser cannot draw the garden because WebGL 2 is off.');
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', initRenderer);
  try { await loadAssets(); }
  catch { return fail('Some of the garden did not load. Check your connection, then reload the page.'); }
  try { initRenderer(); }
  catch (error) { console.error(error); return fail('This device could not draw the garden.'); }
  document.addEventListener('visibilitychange', watch); watch();
}
start();
