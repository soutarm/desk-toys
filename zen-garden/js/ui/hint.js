// First visit: shows that the sand can be touched. Goes on the first touch, or by itself.
import {state} from '../state.js';
import {store} from '../storage.js';
import {$, openSheet, onSheetChange} from './menus.js';
import {say} from './messages.js';
import {setAuto} from './settings.js';

let showing = false, timer;

function suggestAuto() {                         // for people who ask for less motion, who find it switched off
  if (openSheet()) return void setTimeout(suggestAuto, 3000);
  if (!state.auto && !store.get('asked', 0)) { store.set('asked', 1); say('The garden can also rake itself, slowly.', 9000, ['Start auto', () => setAuto(true)]); }
}
export function endHint() {
  if (!showing) return;
  showing = false; clearTimeout(timer); store.set('hinted', 1);
  $('hint').classList.add('gone'); setTimeout(() => { $('hint').hidden = true; }, 400);
  setTimeout(suggestAuto, 6000);
}
export function startHint() {
  if (store.get('hinted', 0)) return;
  $('hint-text').textContent = 'Drag to rake the sand. You can move the rocks too.';
  $('hint').hidden = false; showing = true; timer = setTimeout(endHint, 12000);
}
onSheetChange(name => { if (name) endHint(); });
