// First visit: shows that the liquid and the toys can be touched. Goes on the first touch, or by itself.
import {isPhone} from '../device.js';
import {state} from '../state.js';
import {store} from '../storage.js';
import {W, H} from '../sim/fluid.js';
import {toggleTilt} from '../input/motion.js';
import {$, openSheet, onSheetChange} from './menus.js';
import {say} from './messages.js';

let showing = false, timer;
export const hintShowing = () => showing;

function suggestTilt() {
  if (openSheet()) return void setTimeout(suggestTilt, 3000);
  if (isPhone && !state.tilting && store.get('tilt', 1)) say('Move the water by tilting your phone.', 9000, ['Turn on tilt', toggleTilt]);
}
export function endHint() {
  if (!showing) return;
  showing = false; clearTimeout(timer); store.set('hinted', 1);
  $('hint').classList.add('gone'); setTimeout(() => { $('hint').hidden = true; }, 400);
  setTimeout(suggestTilt, 1500);
}
export function startHint() {
  if (store.get('hinted', 0)) return suggestTilt();
  const lines = ['Drag to stir the liquid.', state.boat && 'Grab the boat.', state.fish.length && 'Chase the fish.'].filter(Boolean);
  $('hint-text').innerHTML = lines.map(line => `<span>${line}</span>`).join(' ');
  $('hint-ring').hidden = !state.boat; $('hint').hidden = false; showing = true; timer = setTimeout(endHint, 12000);
}
export function moveHint() {                    // the ring follows the boat
  if (!showing || !state.boat) return;
  const {clientWidth, clientHeight} = $('tank'), {x, y} = state.boat;
  $('hint-ring').style.transform = `translate(${(x - 1) / W * clientWidth}px,${(1 - (y - 1) / H) * clientHeight - 6}px)`;
}
onSheetChange(name => { if (name) endHint(); });
