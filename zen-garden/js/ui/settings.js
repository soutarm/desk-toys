// The Settings sheet: auto, the sliders, and which sand
import {settings, state} from '../state.js';
import {store} from '../storage.js';
import {wantsStill} from '../device.js';
import {toggleTilt, onTiltChange} from '../input/motion.js';
import {setCount, describe} from '../sim/rocks.js';
import {SANDS} from '../render/sands.js';
import {$, press, wake} from './menus.js';
import {showSlider} from './sliders.js';
import {addChoices, check} from './choices.js';

const SLIDERS = ['speed', 'rocks', 'light'];     // the value set in index.html is the default, and what Reset goes back to
const CREAM = 1;
const COMPASS = ['the top', 'the top right', 'the right', 'the bottom right', 'the bottom', 'the bottom left', 'the left', 'the top left'];

export const saveRocks = () => store.setPlaces('places', describe());

export function setAuto(on) {
  state.auto = on; state.quiet = 0;
  press($('auto'), on); $('speed').disabled = !on;
  store.set('auto', on ? 1 : 0);
}
function setSand(i) {
  settings.sand = i; store.set('sand', i);
  $('sand-name').textContent = SANDS[i].name; check('sands', i);
}
function apply() {
  settings.speed = $('speed').value / 100; showSlider('speed', $('speed').value + '%');
  settings.light = +$('light').value; showSlider('light');
  $('light-dial').style.setProperty('--turn', settings.light + 'deg'); $('light').setAttribute('aria-valuetext', 'From ' + COMPASS[Math.round(settings.light / 45) % 8]);
  showSlider('rocks', +$('rocks').value || 'none');
}
function changed() {
  apply(); for (const id of SLIDERS) store.set(id, $(id).value);
  wake();
}
function changeRocks() { setCount(+$('rocks').value); saveRocks(); }

// Before the garden is laid: what was chosen last time. onReset: puts the garden back as it was at the very start.
export function initSettings(onReset) {
  for (const id of SLIDERS) { $(id).value = store.get(id, $(id).defaultValue); $(id).oninput = changed; }
  $('rocks').addEventListener('input', changeRocks);
  addChoices('sands', SANDS.map(({name, shown}) => { const dot = document.createElement('i'); dot.style.setProperty('--sand', shown); return {name, picture: dot}; }), i => { setSand(i); wake(); });
  const sand = store.get('sand', CREAM); setSand(SANDS[sand] ? sand : CREAM);
  apply();
  $('tilt').onclick = toggleTilt; onTiltChange(on => press($('tilt'), on));
  $('auto').onclick = () => { setAuto(!state.auto); wake(); };
  setAuto(!!store.get('auto', wantsStill ? 0 : 1));
  $('reset').onclick = () => {
    for (const id of SLIDERS) $(id).value = $(id).defaultValue;
    setSand(CREAM); setAuto(!wantsStill); changed(); onReset();
  };
}
