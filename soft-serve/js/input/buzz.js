// Lets you feel what happens, on phones that let a page use the motor. iPhones do not. feel.js says what each thing feels like.
// Inside the Android app, window.DeskToysApp can also set how strong each pulse is.
import {desk, onDesk} from '../desk.js';
import {next, strengthOf} from './feel.js';

const app = window.DeskToysApp; let on = desk.buzz, until = 0; onDesk(() => { on = desk.buzz; });
export const canBuzz = !!app?.feel || typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
export function buzz(events) {
  if (!canBuzz || !on) return;
  const feel = next(events, performance.now()); if (!feel) return; until = performance.now() + feel.reduce((sum, ms) => sum + ms, 0) + 90;
  if (app?.feel) app.feel(feel.join(), strengthOf(feel).join()); else navigator.vibrate(feel);
}
export const buzzing = () => performance.now() < until;            // the phone is shaking itself
