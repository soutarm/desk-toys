// The Sound button and its volume. Off until it is asked for.
import {store} from '../storage.js';
import {canSound, setSound, setVolume} from '../sound/speaker.js';
import {$, press, wake} from './menus.js';
import {say} from './messages.js';
import {showSlider} from './sliders.js';

let on = false;

async function turn(wanted) {
  if (wanted && !canSound) return say('This browser cannot make the sounds.');
  on = wanted; press($('sound'), on); $('volume').disabled = !on; store.set('sound', on ? 1 : 0);
  try { await setSound(on); } catch { on = false; press($('sound'), false); $('volume').disabled = true; say('The sound could not start. Please try again.'); }
}
function showVolume() { setVolume($('volume').value / 100); showSlider('volume', $('volume').value + '%'); }

export function initSound() {
  $('volume').value = store.get('volume', $('volume').defaultValue); showVolume();
  $('volume').oninput = () => { store.set('volume', $('volume').value); showVolume(); wake(); };
  $('sound').onclick = () => { turn(!on); wake(); };
  if (!store.get('sound', 0)) return;
  // It was on last time. Browsers wait for a touch before they allow sound, so the first one brings it back.
  on = true; press($('sound'), true); $('volume').disabled = false;
  const first = e => { removeEventListener('pointerup', first); removeEventListener('keyup', first); if (on && !e.target.closest?.('#sound')) turn(true); };
  addEventListener('pointerup', first); addEventListener('keyup', first);
}
