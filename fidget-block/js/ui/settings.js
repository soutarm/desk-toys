// The Settings sheet: colours, the room and the buzz
import {settings} from '../state.js';
import {store} from '../storage.js';
import {toggleTilt, onTiltChange} from '../input/motion.js';
import {canBuzz} from '../input/buzz.js';
import {$, press, wake} from './menus.js';
import {initLookPicker, chooseLook} from './look-picker.js';

const HUES = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Cyan', 'Blue', 'Indigo', 'Purple', 'Magenta', 'Pink'];

function showHue() {
  settings.hue = +$('hue').value; const colour = `hsl(${settings.hue} 45% 45%)`;
  $('hue').style.setProperty('--c', colour); $('hue').nextElementSibling.style.setProperty('--c', colour); $('hue').setAttribute('aria-valuetext', HUES[Math.round(settings.hue / 30) % 12]);
}
function setBuzz(on) { settings.buzz = on; press($('buzz'), on); store.set('buzz', on ? 1 : 0); }

export function initSettings() {
  initLookPicker();
  $('hue').value = store.get('hue', $('hue').defaultValue); showHue();
  $('hue').oninput = () => { showHue(); store.set('hue', $('hue').value); wake(); };
  $('tilt').onclick = toggleTilt; onTiltChange(on => press($('tilt'), on));
  $('buzz').disabled = !canBuzz; setBuzz(!!store.get('buzz', 1));
  $('buzz').onclick = () => { setBuzz(!settings.buzz); wake(); };
  $('reset').onclick = () => { $('hue').value = $('hue').defaultValue; showHue(); store.set('hue', $('hue').value); chooseLook(0); wake(); };
}
