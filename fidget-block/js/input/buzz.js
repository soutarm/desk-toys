// Lets you feel what happens, on phones that let a page use the motor. iPhones do not. feel.js says what each thing feels like.
import {settings} from '../state.js';
import {next} from './feel.js';

export const canBuzz = typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
export function buzz(events) {
  if (!canBuzz || !settings.buzz) return;
  const feel = next(events, performance.now()); if (feel) navigator.vibrate(feel);
}
