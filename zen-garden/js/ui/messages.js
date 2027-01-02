// Short messages over the garden
import {$, wake, onSheetChange} from './menus.js';

let timer;
// action: [label, what it does] adds a button. Empty text clears the message.
export function say(text, ms = 9000, action) {
  const message = $('message');
  message.textContent = text; message.hidden = !text; clearTimeout(timer); wake();
  if (action) message.append(Object.assign(document.createElement('button'), {textContent: action[0], onclick() { say(''); action[1](); }}));
  // a long one on a small screen stays fully in view, and below the corner buttons if it is wide enough to reach them
  const left = message.offsetLeft - message.offsetWidth / 2, corner = $('corner-buttons').offsetTop + $('corner-buttons').offsetHeight + 8, buttons = $('home').offsetLeft + $('home').offsetWidth;
  message.style.top = text ? `max(25%, ${Math.ceil(message.offsetHeight / 2) + (left < buttons ? corner : 10)}px)` : '';
  if (text) timer = setTimeout(() => { message.hidden = true; }, ms);
}
onSheetChange(name => { if (name) $('message').hidden = true; });
