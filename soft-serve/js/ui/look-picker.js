// The colours in Settings: of the machine, and of what it pours
import {LOOKS, SCOOPS} from '../looks.js';
import {nozzle} from '../sim/pour.js';
import {settings} from '../state.js';
import {store} from '../storage.js';
import {$, wake} from './menus.js';

// box: where its swatches go. label: where its name is shown. key: what it sets, and is remembered as. paint: what a swatch looks like
function picker(box, label, key, list, paint, then = () => { }) {
  const choose = i => {
    settings[key] = i; store.set(key, i); $(label).textContent = list[i].name; then();
    [...$(box).children].forEach((button, k) => { button.setAttribute('aria-checked', k === i); button.tabIndex = k === i ? 0 : -1; });
  };
  list.forEach((choice, i) => {
    const button = document.createElement('button'), swatch = document.createElement('i');
    button.role = 'radio'; button.setAttribute('aria-label', choice.name); button.title = choice.name; swatch.style.setProperty('--look', paint(choice));
    button.append(swatch); button.onclick = () => { choose(i); wake(); }; $(box).append(button);
  });
  $(box).onkeydown = e => {
    const way = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!way) return;
    e.preventDefault(); choose((settings[key] + way + list.length) % list.length); $(box).children[settings[key]].focus();
  };
  const saved = store.get(key, 0); choose(list[saved] ? saved : 0); return choose;
}
let chooseLook, chooseScoop;
export function initLookPicker() {
  const buttons = [...document.querySelectorAll('#levers button')], nameLevers = () => { nozzle.set = settings.scoop; SCOOPS[settings.scoop].each.forEach(([name], i) => { buttons[i].textContent = 'Pour ' + name.toLowerCase(); }); };
  chooseScoop = picker('scoops', 'scoop-name', 'scoop', SCOOPS, ({each: [[, a], [, b], [, c]]}) => `conic-gradient(${a} 0 33.3%, ${b} 0 66.6%, ${c} 0)`, nameLevers);
  chooseLook = picker('looks', 'look-name', 'look', LOOKS, ({body, trim}) => `linear-gradient(135deg, ${body} 62%, ${trim} 0)`);
}
export function resetLooks() { chooseLook(0); chooseScoop(0); }
