// Passes on what has just happened, how fast it is pouring, how fast the belt is going and how much it is being stirred, to voice.js
import {belt} from '../sim/belt.js';
import {inAir} from '../sim/cream.js';
import {mess} from '../sim/machine.js';
import {flowing} from '../sim/pour.js';
import {listening, tell} from './speaker.js';

export const heard = {};          // the last news sent, for the tests
export function listen(events) { if (listening()) tell(Object.assign(heard, {events, pour: flowing(), laying: inAir() ? 1 : 0, belt: Math.min(1, Math.abs(belt.speed) / 8), stir: mess.stir})); }
