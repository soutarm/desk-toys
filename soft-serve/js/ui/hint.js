// First visit: a hand shows how the machine works, one thing at a time, with a few words. Goes once the belt has moved, or by itself.
import {onScreen} from '../frame.js';
import {gripAt} from '../render/parts.js';
import {BOWL, EDGE, TOP} from '../sim/place.js';
import {state} from '../state.js';
import {store} from '../storage.js';
import {$, onSheetChange} from './menus.js';

const STEPS = {pour: ['Hold a lever down to pour.', () => gripAt(1, 0)], push: ['Push the ice cream about with your fingers.', () => [0, EDGE + .75, 0]], top: ['Pick up a cherry, or the sprinkles.', () => [BOWL.x, .3, BOWL.z]], swipe: ['Push the belt along for a fresh cone.', () => [0, TOP, .6]]};      // what it says, and where the hand is
let showing = '', timer;
function end() {
  if (!showing) return;
  showing = ''; clearTimeout(timer); store.set('hinted', 1);
  $('hint').classList.add('gone'); setTimeout(() => { $('hint').hidden = true; }, 400);
}
function say(what, long, then = end) {
  const [words, where] = STEPS[what], [x, y] = onScreen(state.view, where()); showing = what; $('hint-text').textContent = words; $('hint-hand').dataset.does = what; $('hint-hand').style.left = x + 'px'; $('hint-hand').style.top = y + 'px';
  clearTimeout(timer); timer = setTimeout(then, long);
}
export function did(what) { if (what !== showing) return; if (what === 'swipe') return end(); showing = 'waiting'; clearTimeout(timer); timer = setTimeout(() => say('push', 6000, () => say('top', 7000, () => say('swipe', 9000))), 2500); }
export function startHint() { if (store.get('hinted', 0)) return; $('hint').hidden = false; say('pour', 20000); }
onSheetChange(name => { if (name) end(); });
