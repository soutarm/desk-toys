// Which Quality to draw at. A chosen one is kept to. Otherwise it starts with whatever worked last time, or Fast the first time, and only moves
// up to Best once the computer has shown that it has time to spare. If it turns out too slow, it moves down again.
import {settings} from './state.js';
import {store} from './storage.js';
import {FAST, BEST} from './render/quality.js';
import {prepare} from './render/renderer.js';

const SPARE = 1 / 45, SLOW = 1 / 38;            // seconds a frame takes
const LOOK_FOR = 1.5;                           // seconds of frames to judge by
let level = -1, busy = false, most = BEST, wanted = null, tell = () => { };

export const nowAt = () => level;
export const onLevel = call => { tell = call; };

// The page can hang while a level is being made ready. A note left behind says so the next time, and that level is not tried again by itself.
async function go(to) {
  busy = true; store.set('trying', to + 1);
  try { await prepare(to); level = to; if (settings.quality === null) store.set('worked', to); tell(level); } finally { busy = false; }
}
// Call once a level has been drawn and the page is still answering
export const survived = () => store.set('trying', 0);

export async function firstLevel() {
  const hung = store.get('trying', 0) - 1; most = store.get('most', BEST);
  if (hung > FAST) { most = hung - 1; settings.quality = null; store.set('most', most); store.set('chosen', -1); }
  if (hung >= 0) store.set('worked', FAST);
  await go(hung >= 0 ? FAST : settings.quality ?? Math.min(most, store.get('worked', FAST)));
}

// Once a frame. usual: how long frames take of late, and drawnFor: seconds since the last change. True if the level has just been asked to change.
export function consider(usual, drawnFor) {
  if (busy) return false;
  if (settings.quality !== wanted) { wanted = settings.quality; if (wanted !== null) store.set('most', most = BEST); }                // chosen by hand: try it, whatever happened before
  const to = wanted ?? (drawnFor < LOOK_FOR ? level : usual > SLOW && level > FAST ? (most = level - 1) : usual < SPARE && level < most ? most : level);
  if (to === level) return false;
  go(to).catch(() => { most = FAST; settings.quality = null; }); return true;
}
