// First visit: says how the block works. Goes once it has been turned, or by itself.
import {store} from '../storage.js';
import {$, onSheetChange} from './menus.js';

let showing = false, timer;
export function endHint() {
  if (!showing) return;
  showing = false; clearTimeout(timer); store.set('hinted', 1);
  $('hint').classList.add('gone'); setTimeout(() => { $('hint').hidden = true; }, 400);
}
export function startHint() {
  if (store.get('hinted', 0)) return;
  $('hint-text').textContent = matchMedia('(pointer:fine)').matches ? 'Six sides to play with. Use the arrows to turn the block.' : 'Six sides to play with. Swipe beside the block to turn it.';
  $('hint').hidden = false; showing = true; timer = setTimeout(endHint, 12000);
}
onSheetChange(name => { if (name) endHint(); });
