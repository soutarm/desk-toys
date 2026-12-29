// A row of pictures to pick one from, worked by touch or by the arrow keys
import {$} from './menus.js';

// choices: [{name, picture, label}]. label: show the name under the picture as well.
export function addChoices(id, choices, onPick) {
  const buttons = choices.map(({name, picture, label}, i) => {
    const button = Object.assign(document.createElement('button'), {title: name, onclick: () => onPick(i)});
    button.setAttribute('role', 'radio'); button.setAttribute('aria-label', name); button.append(picture);
    if (label) button.append(name);
    button.onkeydown = e => {
      const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
      if (step) { e.preventDefault(); const next = (i + step + choices.length) % choices.length; buttons[next].focus(); onPick(next); }
    };
    return button;
  });
  $(id).replaceChildren(...buttons);
}
export const check = (id, chosen) => [...$(id).children].forEach((button, i) => { button.setAttribute('aria-checked', i === chosen); button.tabIndex = i === chosen ? 0 : -1; });
