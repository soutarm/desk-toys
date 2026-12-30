// Which Quality to draw at. A chosen one is kept to. Otherwise it starts with whatever worked last time, or Fast the first time, and only moves
// up, one level at a time, once the computer has shown that it has time to spare. If it turns out too slow, it moves down again.
import {settings} from './state.js';
import {store} from './storage.js';
import {FAST, BEST} from './render/quality.js';
import {prepare} from './render/renderer.js';

const SPARE = 1 / 45, SLOW = 1 / 38;            // seconds a frame takes
const LOOK_FOR = 1.5;                           // seconds of frames to judge by
const GONE = 3000;                              // milliseconds. Leaving sooner than this is only leaving, not giving up on a page that hangs
let level = -1, busy = false, most = BEST, wanted = null, trying = 0, began = 0, tell = () => { };

export const nowAt = () => level;
export const onLevel = call => { tell = call; };

// The page can hang while a level is being made ready. A note left behind says so the next time, and that level is not tried again by itself.
async function go(to) {
  busy = true; trying = to + 1; began = performance.now(); store.set('trying', trying);
  try { await prepare(to); level = to; if (settings.quality === null) store.set('worked', to); tell(level); } finally { busy = false; }
}
// Call once a level has been drawn and the page is still answering
export const survived = () => store.set('trying', trying = 0);
// Call when the page goes out of sight, and when it comes back
export const leave = () => { if (trying && performance.now() - began < GONE) store.set('trying', 0); };
export const comeBack = () => { if (trying) store.set('trying', trying); };

function failed(to) {                           // could not be made at all, so stay below it
  most = Math.max(FAST, to - 1); store.set('most', most); settings.quality = wanted = null; store.set('chosen', -1); survived(); tell(level);
}
export async function firstLevel() {
  const hung = store.get('trying', 0) - 1; most = store.get('most', BEST);
  if (hung > FAST) { most = hung - 1; settings.quality = null; store.set('most', most); store.set('chosen', -1); }
  if (hung >= 0) store.set('worked', FAST);
  const to = hung >= 0 ? FAST : settings.quality ?? Math.min(most, store.get('worked', FAST));
  try { await go(to); } catch (e) { if (to === FAST) throw e; failed(to); await go(FAST); }
}

// Once a frame. usual: how long frames take of late, and drawnFor: seconds since the last change. True if the level has just been asked to change.
export function consider(usual, drawnFor) {
  if (busy) return false;
  if (settings.quality !== wanted) { wanted = settings.quality; if (wanted !== null) store.set('most', most = BEST); }                // chosen by hand: try it, whatever happened before
  const to = wanted ?? (drawnFor < LOOK_FOR ? level : usual > SLOW && level > FAST ? (most = level - 1) : usual < SPARE && level < most ? level + 1 : level);
  if (to === level) return false;
  go(to).catch(() => failed(to)); return true;
}
