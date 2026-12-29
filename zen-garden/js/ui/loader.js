// Takes the loader away, once there is a garden to see or something to say about why there is not
import {$} from './menus.js';

export function endLoading() {
  document.body.classList.remove('loading'); dispatchEvent(new Event('toy-started'));
  setTimeout(() => { $('loader').hidden = true; }, 600);
}
