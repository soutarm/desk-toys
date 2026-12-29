// The colours in Settings
import {LOOKS} from '../looks.js';
import {settings} from '../state.js';
import {store} from '../storage.js';
import {$, wake} from './menus.js';

function show() {
  $('look-name').textContent = LOOKS[settings.look].name;
  [...$('looks').children].forEach((button, i) => { button.setAttribute('aria-checked', i === settings.look); button.tabIndex = i === settings.look ? 0 : -1; });
}
export function chooseLook(i) { settings.look = i; store.set('look', i); show(); }

export function initLookPicker() {
  LOOKS.forEach(({name, block, second, third}, i) => {
    const button = document.createElement('button'), swatch = document.createElement('i');
    button.role = 'radio'; button.setAttribute('aria-label', name); button.title = name; swatch.style.setProperty('--look', `conic-gradient(${second} 0 25%, ${third} 0 50%, ${block} 0)`);
    button.append(swatch); button.onclick = () => { chooseLook(i); wake(); };
    $('looks').append(button);
  });
  $('looks').onkeydown = e => {
    const way = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!way) return;
    e.preventDefault(); chooseLook((settings.look + way + LOOKS.length) % LOOKS.length); $('looks').children[settings.look].focus();
  };
  const saved = store.get('look', 0); chooseLook(LOOKS[saved] ? saved : 0);
}
