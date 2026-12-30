// The Settings sheet: auto, tilt, metals and the sliders
import {wantsStill} from '../device.js';
import {settings, state} from '../state.js';
import {store} from '../storage.js';
import {toggleTilt, onTiltChange} from '../input/motion.js';
import {$, press, wake, openSheet, showSheet} from './menus.js';
import {LEVELS} from '../render/quality.js';
import {nowAt, onLevel} from '../level.js';
import {showSlider} from './sliders.js';
import {initFinishPicker, chooseFinish} from './finish-picker.js';

const HUES = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Cyan', 'Blue', 'Indigo', 'Purple', 'Magenta', 'Pink'];
const SLIDERS = ['hue', 'count', 'speed'];         // The value set in index.html is the default, and what Reset goes back to

function apply() {
  settings.hue = +$('hue').value; settings.count = +$('count').value; settings.pace = $('speed').value / 100;
  const colour = `hsl(${settings.hue} 45% 45%)`; $('hue').style.setProperty('--c', colour); $('hue').nextElementSibling.style.setProperty('--c', colour);
  $('hue').setAttribute('aria-valuetext', HUES[Math.round(settings.hue / 30) % 12]);
  showSlider('count', settings.count); showSlider('speed', $('speed').value + '%');
}
// Quality is left to level.js until someone chooses one
function showQuality() {
  const level = settings.quality ?? Math.max(0, nowAt()), {name} = LEVELS[level]; $('quality').value = level; showSlider('quality', name); $('quality').setAttribute('aria-valuetext', name);
}
function chooseQuality(level) { settings.quality = level; store.set('chosen', level ?? -1); showQuality(); }
const save = () => { for (const id of SLIDERS) store.set(id, $(id).value); };
function setAuto(on) { state.auto = on; press($('auto'), on); store.set('auto', on ? 1 : 0); }

export function initSettings() {
  initFinishPicker();
  for (const id of SLIDERS) {
    $(id).value = store.get(id, $(id).defaultValue);
    $(id).oninput = () => { apply(); save(); wake(); };
  }
  const chosen = store.get('chosen', -1); settings.quality = LEVELS[chosen] ? chosen : null; showQuality(); onLevel(showQuality);
  $('quality').oninput = () => { chooseQuality(+$('quality').value); wake(); };
  apply();
  $('reset').onclick = () => { for (const id of SLIDERS) $(id).value = $(id).defaultValue; chooseFinish(0); chooseQuality(null); apply(); save(); wake(); };
  $('auto').onclick = () => { setAuto(!state.auto); wake(); };
  setAuto(!!store.get('auto', wantsStill ? 0 : 1));
  $('tilt').onclick = toggleTilt;
  onTiltChange(on => {
    press($('tilt'), on);
    if (on && openSheet() === 'settings') showSheet();           // out of the way, time to play
  });
}
