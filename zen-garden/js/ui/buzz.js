// The Buzz button: whether the phone may use its motor. Greyed out where it cannot.
import {canBuzz, setBuzz} from '../input/buzz.js';
import {store} from '../storage.js';
import {$, press, wake} from './menus.js';

export function initBuzz() {
  let on = true; const show = wanted => { on = wanted; setBuzz(on); press($('buzz'), on && canBuzz); };
  $('buzz').disabled = !canBuzz; show(!!store.get('buzz', 1));
  $('buzz').onclick = () => { show(!on); store.set('buzz', on ? 1 : 0); wake(); };
}
