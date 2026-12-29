// First visit: shows that the wax can be touched. Goes on the first touch, or by itself.
import {isPhone} from '../device.js';
import {state} from '../state.js';
import {store} from '../storage.js';
import {toggleTilt} from '../input/motion.js';
import {$, openSheet, onSheetChange} from './menus.js';
import {say} from './messages.js';

let showing = false, timer;

function suggestTilt() {
  if (openSheet()) return void setTimeout(suggestTilt, 3000);
  if (isPhone && !state.tilting && store.get('tilt', 1)) say('Move the wax by tilting your phone.', 9000, ['Turn on tilt', toggleTilt]);
}
export function endHint() {
  if (!showing) return;
  showing = false; clearTimeout(timer); store.set('hinted', 1);
  $('hint').classList.add('gone'); setTimeout(() => { $('hint').hidden = true; }, 400);
  setTimeout(suggestTilt, 1500);
}
export function startHint() {
  if (store.get('hinted', 0)) return void setTimeout(suggestTilt, 1500);
  $('hint-text').textContent = 'Drag to push and warm the wax.';
  $('hint').hidden = false; showing = true; timer = setTimeout(endHint, 12000);
}
onSheetChange(name => { if (name) endHint(); });
