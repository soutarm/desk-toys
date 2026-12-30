// Starts everything and runs the loop: work out which way is down, swing the balls, draw
import {clamp} from './config.js';
import {screenAngle} from './device.js';
import {settings, state} from './state.js';
import {lookAt} from './frame.js';
import {comeBack, consider, firstLevel, leave, nowAt, survived} from './level.js';
import {habits, setCount, step, lift, isStill, held, takeKnocks} from './sim/cradle.js';
import {canvas, gl} from './render/webgl.js';
import {loadAssets, initRenderer, draw} from './render/renderer.js';
import {LEVELS} from './render/quality.js';
import {initTouch} from './input/touch.js';
import {initMotion, pull} from './input/motion.js';
import {follow, lightFrom} from './input/light.js';
import {initMenus, openSheet, showSheet} from './ui/menus.js';
import {initFullscreen} from './ui/fullscreen.js';
import {initSettings} from './ui/settings.js';
import {initSound} from './ui/sound.js';
import {initBuzz} from './ui/buzz.js';
import {feel} from './input/feel.js';
import {listen} from './sound/listen.js';
import {initSensorDetails} from './ui/sensor-details.js';
import {startHint, endHint} from './ui/hint.js';
import {say} from './ui/messages.js';
import {hideLoader} from './ui/loader.js';

const MOST_LEAN = .7, SLOW = 1 / 38, SLOWEST_CAP = 1 / 25, COARSEST = .5;       // a phone that draws slower than this gets fewer pixels, down to half
let last = 0, count = 0, lean = 0, drawn = '', request = 0, sharp = 1, usual = 1 / 60, settled = 0, level = -1, frames = 0, alive = 0, full = 0, capped = false, shape = '';

function fit() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false;
  if (count !== settings.count) setCount(count = settings.count);
  if (level !== nowAt()) { level = nowAt(); sharp = 1; usual = 1 / 60; settled = frames = alive = 0; drawn = ''; capped = false; }       // a new level gets a fresh start
  if (shape !== (shape = w + 'x' + h)) capped = false;
  const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(LEVELS[level].most / (w * h))) * sharp, wide = Math.round(w * scale), high = Math.round(h * scale);
  if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; drawn = ''; }
  state.view = lookAt(w, h, count, state.turn); habits.swing = state.view.swing; return true;
}
function keepUp(dt) {                       // watches how long frames take, and changes the level or the number of pixels to suit
  if (++frames < 6) return;                   // the first few are always slow
  usual += (dt - usual) * .06; settled += dt;
  if (settled < 1.5 || usual < SLOW || capped) return;
  if (sharp === 1) full = usual;
  if (sharp > COARSEST) sharp = Math.max(COARSEST, sharp * .8);
  else if (usual > full * .9 && usual < SLOWEST_CAP) { sharp = 1; capped = true; }       // a quarter of the pixels took as long, so the browser is holding frames back to save power
  else return;
  usual = 1 / 60; settled = 0;
}
function leaning(dt) {                      // the angle that is straight down on the screen
  let to = 0;
  if (state.tilting) {
    const a = screenAngle() * Math.PI / 180, x = pull.x * Math.cos(a) - pull.y * Math.sin(a), y = pull.x * Math.sin(a) + pull.y * Math.cos(a);
    to = clamp(Math.atan2(x, Math.max(-y, .45)), -MOST_LEAN, MOST_LEAN);       // if the phone lies flat, the base counts as the bottom
    if (Math.abs(to) < .02) to = 0;
  }
  return lean += (to - lean) * Math.min(1, dt * 14);
}

function frame(now) {
  request = requestAnimationFrame(frame);
  if (gl.isContextLost()) return;
  const dt = clamp((now - last) / 1000, 0, .1); last = now;
  if (!fit()) return;
  follow(dt, state.tilting); step(dt, leaning(dt), settings.pace, state.auto);
  const knocks = takeKnocks(); feel(dt, knocks, lean, state.auto); listen(knocks);
  if (alive && ++alive === 12) survived();        // still answering, well after the first picture at this level
  consider(capped ? SLOW : usual, settled);
  // nothing is drawn while nothing moves, which saves the battery
  const looks = [state.turn, settings.finish, settings.hue, level, settings.quality, settings.count, lean.toFixed(4), ...lightFrom([1, 2, 3]).map(v => v.toFixed(2))].join();
  if (looks === drawn && isStill(lean) && !held()) return;
  draw(state.view, level); drawn = looks; alive ||= 1; keepUp(dt);
}

// Nothing runs while the page is out of sight, and time does not jump when it comes back
function watch() {
  cancelAnimationFrame(request); request = 0;
  if (!document.hidden) { last = performance.now(); request = requestAnimationFrame(frame); }
}

async function start() {
  initMenus(); initFullscreen(); initSettings(); initSound(); initBuzz(); initSensorDetails();
  initTouch(() => { endHint(); if (openSheet()) showSheet(); });        // touching the cradle puts any menu away
  if (!gl) { hideLoader(); return say('This browser cannot draw the cradle because WebGL 2 is off.', 60000); }
  initMotion(); addEventListener('pagehide', leave); addEventListener('pageshow', comeBack);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else comeBack(); });       // from the start, as the first level can take a while
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', async () => { cancelAnimationFrame(request); initRenderer(); await firstLevel(); level = -1; watch(); });
  try { await loadAssets(); }
  catch { hideLoader(); return say('Some of the cradle did not load. Check your connection, then reload the page.', 60000); }
  initRenderer(); await firstLevel(); fit(); if (state.auto) lift(true);       // the first ball is already up, about to drop
  last = performance.now(); frame(last); hideLoader(); startHint();
  document.addEventListener('visibilitychange', watch); watch();
}
start();
