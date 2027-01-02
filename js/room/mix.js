// The books mix the music: each one is a part of it, and a press turns that part off or on
import {musicPlaying} from '../options.js';
import {setMix} from '../sound/speaker.js';
import {$, keep} from './touch.js';

const PARTS = {pink: ['bass', 'Bass'], blue: ['piano', 'Piano'], purple: ['percussion', 'Percussion'], yellow: ['background', 'Pads and waves']};
const label = $('shelf-label'), off = new Set((keep.get('mix') || '').split(',').filter(id => PARTS[id]));
let hide;

function show() {
  for (const id in PARTS) { $(id).classList.toggle('off', off.has(id)); $(id).setAttribute('aria-pressed', !off.has(id)); }
  setMix([...off].map(id => PARTS[id][0]));
}
export function press(book) {                   // only while the music plays, so that nothing changes without being heard
  if (!PARTS[book.id] || !musicPlaying()) return;
  off.delete(book.id) || off.add(book.id); keep.set('mix', [...off].join()); show();
  label.textContent = PARTS[book.id][1] + (off.has(book.id) ? ' off' : ' on'); label.classList.add('shown'); clearTimeout(hide); hide = setTimeout(() => label.classList.remove('shown'), 1500);
}
if (off.size) show(); else for (const id in PARTS) $(id).setAttribute('aria-pressed', true);
