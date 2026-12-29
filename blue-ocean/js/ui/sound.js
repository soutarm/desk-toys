// The Sound button and its volume. Off until it is asked for.
import {store} from '../storage.js';
import {canSound, onWaiting, setSound, setVolume} from '../sound/speaker.js';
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
  // Browsers can hold the sound back until the page is touched: on opening it, or after a call or another app. Say so, and let any touch do.
  let waiting = false; onWaiting(now => { waiting = now; $('wake-sound').hidden = !now; });
  const touched = e => { if (waiting && !e.target.closest?.('#sound')) turn(true); };
  addEventListener('pointerup', touched, true); addEventListener('keyup', touched, true);
  if (store.get('sound', 0) && canSound) turn(true);           // it was on last time
}
