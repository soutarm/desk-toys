// Everything that moves, one step at a time
import * as belt from './belt.js';
import * as cream from './cream.js';
import * as levers from './levers.js';
import * as pour from './pour.js';

export const mess = {stir: 0};                       // how much the fingers are stirring, for the sound
export function step(dt) {
  const moving = levers.step(dt), sliding = belt.step(dt, pour.flowing() > 0 || cream.busy()), held = pour.step(dt, belt.belt.at), stirred = cream.step(dt, belt.belt.at, held);
  mess.stir += (Math.min(1, stirred / 60) - mess.stir) * Math.min(1, dt * 12); return moving || sliding || held >= 0 || cream.busy() || cream.fingers.size > 0;
}
