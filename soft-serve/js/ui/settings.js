// The Settings sheet: colours and the room
import {settings} from '../state.js';
import {store} from '../storage.js';
import {toggleShake, onShakeChange} from '../input/motion.js';
import {$, press, wake} from './menus.js';
import {initLookPicker, resetLooks} from './look-picker.js';

const HUES = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Cyan', 'Blue', 'Indigo', 'Purple', 'Magenta', 'Pink'];

function showHue() {
  settings.hue = +$('hue').value; const colour = `hsl(${settings.hue} 60% 66%)`;
  $('hue').style.setProperty('--c', colour); $('hue').nextElementSibling.style.setProperty('--c', colour); $('hue').setAttribute('aria-valuetext', HUES[Math.round(settings.hue / 30) % 12]);
}

export function initSettings() {
  initLookPicker();
  $('hue').value = store.get('hue', $('hue').defaultValue); showHue();
  $('hue').oninput = () => { showHue(); store.set('hue', $('hue').value); wake(); };
  $('shake').onclick = toggleShake; onShakeChange(on => press($('shake'), on));
  $('reset').onclick = () => { $('hue').value = $('hue').defaultValue; showHue(); store.set('hue', $('hue').value); resetLooks(); wake(); };
}
