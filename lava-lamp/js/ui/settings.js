// The Settings sheet: tilt, colours and the sliders
import {settings, state} from '../state.js';
import {store} from '../storage.js';
import {toggleTilt, onTiltChange} from '../input/motion.js';
import {$, press, wake} from './menus.js';
import {showSlider} from './sliders.js';
import {initLampPicker, showLamps, chooseLamp} from './lamp-picker.js';

const USUAL_SIZE = 1.5;         // what 100% means to the simulation
const HUES = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Cyan', 'Blue', 'Indigo', 'Purple', 'Magenta', 'Pink'];
// slider: the name its value is remembered under. The value set in index.html is the default, and what Reset goes back to.
const SAVED_AS = {'wax-hue': 'wax', 'light-hue': 'liquid', amount: 'amount', heat: 'heat', size: 'blobs'};

function showHue(id) {
  const slider = $(id), color = `hsl(${slider.value} 95% 55%)`;
  slider.style.setProperty('--c', color); slider.nextElementSibling.style.setProperty('--c', color);
  slider.setAttribute('aria-valuetext', HUES[Math.round(slider.value / 30) % 12]);
}

function apply() {
  const value = Object.fromEntries(Object.keys(SAVED_AS).map(id => [id, +$(id).value]));
  settings.waxHue = value['wax-hue']; settings.lightHue = value['light-hue'];
  settings.amount = value.amount / 100; settings.heat = value.heat / 100; settings.size = value.size / 100 * USUAL_SIZE;
  for (const id of ['heat', 'size']) showSlider(id, value[id] + '%');
  showSlider('amount', Math.round(value.amount / $('amount').max * 100) + '%');       // the slider counts how much of the glass is wax. Full is shown as 100%.
  showHue('wax-hue'); showHue('light-hue'); showLamps();
}
const save = () => { for (const id in SAVED_AS) store.set(SAVED_AS[id], $(id).value); };

function showFlowing() {
  $('flowing').disabled = state.tilting;
  $('flowing').textContent = state.flowing ? 'Pause wax' : 'Start wax';
}

export function initSettings() {
  initLampPicker();
  for (const id in SAVED_AS) {
    $(id).value = store.get(SAVED_AS[id], $(id).defaultValue);
    $(id).oninput = () => { apply(); save(); wake(); };
  }
  apply();
  $('reset').onclick = () => { for (const id in SAVED_AS) $(id).value = $(id).defaultValue; chooseLamp(0); apply(); save(); wake(); };

  $('flowing').onclick = () => { state.flowing = !state.flowing; showFlowing(); wake(); };
  showFlowing();

  $('tilt').onclick = toggleTilt;
  onTiltChange(on => {
    press($('tilt'), on); showFlowing();
  });
}
