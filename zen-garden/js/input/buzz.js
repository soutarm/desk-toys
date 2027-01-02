// The phone's own motor, on phones that let a page use it. iPhones do not. feel.js says what each thing feels like.
// A page can only say how long a buzz is. Inside the Android app, window.DeskToysApp can also set how strong it is.
import {desk, onDesk} from '../desk.js';

const app = window.DeskToysApp, SETTLES = 60;         // milliseconds until the motion sensors stop feeling a buzz
let on = desk.buzz, until = 0, now = 0, force = 0;

export const canBuzz = !!app?.feel || typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
export const hasStrength = !!app?.feel;                // otherwise every buzz is at full strength, and only a very short one feels light
onDesk(() => { on = desk.buzz; });
export const buzzing = () => performance.now() < until + SETTLES;
// long: milliseconds. strong: 0 to 1. A weak one never cuts a stronger one short.
export function buzz(long, strong) {
  if (!canBuzz || !on || (now = performance.now()) < until && strong <= force) return;
  until = now + long; force = strong;
  if (app?.feel) app.feel(Math.round(long) + '', Math.round(30 + 225 * Math.min(1, strong)) + ''); else navigator.vibrate(Math.round(long));
}
