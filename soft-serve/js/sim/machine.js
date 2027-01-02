// Everything that moves, one step at a time
import * as belt from './belt.js';
import * as cream from './cream.js';
import {melt} from './melt.js';
import * as levers from './levers.js';
import * as pour from './pour.js';
import {stepShake} from './shake.js';
import {stepToppings} from './toppings.js';

export const mess = {stir: 0, melting: false};       // stir: how much the fingers are stirring, for the sound. melting: whether any of it has just sunk a little
export function step(dt) {
  const shaken = stepShake(dt), moving = levers.step(dt), sliding = belt.step(dt, pour.flowing() > 0 || cream.busy()), held = pour.step(dt, belt.belt.at), stirred = cream.step(dt, belt.belt.at, held);
  mess.stir += (Math.min(1, stirred / 60) - mess.stir) * Math.min(1, dt * 12); mess.melting = melt(dt, belt.belt.at, held >= 0);
  const loose = stepToppings(dt, belt.belt.at, cream.busy() || mess.melting); return moving || sliding || held >= 0 || cream.busy() || cream.fingers.size > 0 || loose || shaken;
}
