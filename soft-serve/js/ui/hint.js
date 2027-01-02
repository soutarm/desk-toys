// First visit: says how the machine works, one thing at a time. Goes once both have been done, or by itself.
import {store} from '../storage.js';
import {$, onSheetChange} from './menus.js';

const mouse = matchMedia('(pointer:fine)').matches, WORDS = {pour: 'Hold a lever down to pour.', swipe: mouse ? 'Drag sideways or use the arrows for a fresh cone.' : 'Swipe left or right for a fresh cone.'};
let showing = '', timer;
function end() {
  if (!showing) return;
  showing = ''; clearTimeout(timer); store.set('hinted', 1);
  $('hint').classList.add('gone'); setTimeout(() => { $('hint').hidden = true; }, 400);
}
function say(what, long) { showing = what; $('hint-text').textContent = WORDS[what]; clearTimeout(timer); timer = setTimeout(end, long); }
export function did(what) { if (what !== showing) return; if (what === 'swipe') end(); else { clearTimeout(timer); timer = setTimeout(() => say('swipe', 9000), 3500); showing = 'waiting'; } }
export function startHint() { if (store.get('hinted', 0)) return; $('hint').hidden = false; say('pour', 20000); }
onSheetChange(name => { if (name) end(); });
