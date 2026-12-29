// A short buzz for each click, on phones that let a page do that. iPhones do not.
import {settings} from '../state.js';

export const canBuzz = typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
const LENGTHS = {rocker: 14, down: 8, up: 6, pop: 14, unpop: 6, notch: 6, snap: 16, steel: 12, part: 5, land: 18};          // milliseconds
export function buzz(events) {
  if (!canBuzz || !settings.buzz) return;
  const long = Math.max(0, ...events.map(({kind, hard}) => kind === 'steel' && hard < .3 ? 4 : LENGTHS[kind] || 0)); if (long) navigator.vibrate(long);
}
