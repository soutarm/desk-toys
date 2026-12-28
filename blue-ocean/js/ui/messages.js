// Short messages over the water
import {$, wake, onSheetChange} from './menus.js';

let timer;
// action: [label, what it does] adds a button. Empty text clears the message.
export function say(text, ms = 9000, action) {
  const message = $('message');
  message.textContent = text; message.hidden = !text; clearTimeout(timer); wake();
  if (action) message.append(Object.assign(document.createElement('button'), {textContent: action[0], onclick() { say(''); action[1](); }}));
  message.style.top = text ? `max(25%, ${Math.ceil(message.offsetHeight / 2) + 10}px)` : '';      // a long one on a short screen stays fully in view
  if (text) timer = setTimeout(() => { message.hidden = true; }, ms);
}
onSheetChange(name => { if (name) $('message').hidden = true; });
