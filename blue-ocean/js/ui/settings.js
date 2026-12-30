// The Settings sheet, one tab for each kind of thing: motion, liquid, camera and sound. sound.js looks after the last.
import {settings, state} from '../state.js';
import {store} from '../storage.js';
import {toggleTilt, onTiltChange} from '../input/motion.js';
import {toggleCamera, nextLens, setZoom, onCameraChange} from '../input/camera.js';
import {$, press, wake} from './menus.js';
import {showSlider} from './sliders.js';
import {initTabs, openTab} from './tabs.js';

const ORIGINAL_HUE = 212;
const HUES = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Cyan', 'Blue', 'Indigo', 'Purple', 'Magenta', 'Pink'];
// slider: the name its value is remembered under. The value set in index.html is the default, and what Reset goes back to.
const SAVED_AS = {hue: 'hue', fill: 'fill', thickness: 'thick', froth: 'froth', 'rocking-speed': 'pace', 'rocking-depth': 'depth', quality: 'fine'};

function apply() {
  const value = Object.fromEntries(Object.keys(SAVED_AS).map(id => [id, +$(id).value]));
  settings.tint = (value.hue - ORIGINAL_HUE) / 360;
  settings.fill = value.fill / 100;
  settings.flip = 1 - .004 - .55 * Math.pow(value.thickness / 100, 2.2);
  settings.froth = value.froth / 100;
  settings.pace = value['rocking-speed'] / 100;
  settings.depth = value['rocking-depth'] / 100;
  if (settings.quality !== value.quality / 100) { settings.quality = value.quality / 100; settings.qualityChanged = performance.now(); }
  for (const id in SAVED_AS) { store.set(SAVED_AS[id], value[id]); if (id !== 'hue') showSlider(id, value[id] + '%'); }

  const hue = $('hue'), color = `hsl(${value.hue} 90% 50%)`;
  hue.style.setProperty('--c', color); hue.nextElementSibling.style.setProperty('--c', color);
  hue.setAttribute('aria-valuetext', HUES[Math.round(value.hue / 30) % 12]);
}

// Everything stays in its place. What makes no difference at the moment is greyed out.
function showRocking() {
  $('rocking').disabled = state.tilting; for (const id of ['rocking-speed', 'rocking-depth']) $(id).disabled = !state.rocking;
  press($('rocking'), state.rocking);
}

export function initSettings() {
  for (const id in SAVED_AS) {
    $(id).value = store.get(SAVED_AS[id], $(id).defaultValue);
    $(id).oninput = () => { apply(); wake(); };
  }
  apply();
  initTabs();
  $('reset').onclick = () => { for (const slider of $(openTab()).querySelectorAll('input')) { slider.value = slider.defaultValue; slider.oninput(); } };       // only the tab that is open

  $('rocking').onclick = () => { state.rocking = !state.rocking; showRocking(); wake(); };
  showRocking();

  $('tilt').onclick = toggleTilt;
  onTiltChange(on => {
    press($('tilt'), on); showRocking();
  });

  const zoom = $('zoom');
  zoom.value = store.get('zoom', 0); showSlider('zoom'); setZoom(zoom.value / 100);
  zoom.oninput = () => { store.set('zoom', zoom.value); showSlider('zoom'); setZoom(zoom.value / 100); wake(); };
  $('pass-through').onclick = toggleCamera;
  $('switch-lens').onclick = () => { nextLens(); wake(); };
  onCameraChange(({live, zoom: reading, lenses}) => {
    press($('pass-through'), live); zoom.disabled = !live; showSlider('zoom', live ? reading : 'Off');
    $('switch-lens').disabled = lenses < 2;
  });
}
