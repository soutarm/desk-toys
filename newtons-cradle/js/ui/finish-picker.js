// The metals in Settings
import {FINISHES} from '../finishes.js';
import {settings} from '../state.js';
import {store} from '../storage.js';
import {$, wake} from './menus.js';

function show() {
  $('finish-name').textContent = FINISHES[settings.finish].name;
  [...$('finishes').children].forEach((button, i) => { button.setAttribute('aria-checked', i === settings.finish); button.tabIndex = i === settings.finish ? 0 : -1; });
}
export function chooseFinish(i) { settings.finish = i; store.set('finish', i); show(); }

export function initFinishPicker() {
  FINISHES.forEach(({name, shown}, i) => {
    const button = document.createElement('button'), swatch = document.createElement('i');
    button.role = 'radio'; button.setAttribute('aria-label', name); button.title = name; swatch.style.setProperty('--metal', shown);
    button.append(swatch); button.onclick = () => { chooseFinish(i); wake(); };
    $('finishes').append(button);
  });
  $('finishes').onkeydown = e => {
    const way = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!way) return;
    e.preventDefault(); chooseFinish((settings.finish + way + FINISHES.length) % FINISHES.length); $('finishes').children[settings.finish].focus();
  };
  const saved = store.get('finish', 0); chooseFinish(FINISHES[saved] ? saved : 0);
}
