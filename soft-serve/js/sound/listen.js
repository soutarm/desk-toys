// Passes on what has just happened, how fast it is pouring and how fast the belt is going, to voice.js
import {belt} from '../sim/belt.js';
import {flowing} from '../sim/pour.js';
import {listening, tell} from './speaker.js';

export const heard = {};          // the last news sent, for the tests
export function listen(events) { if (listening()) tell(Object.assign(heard, {events, pour: flowing(), laying: belt.swirl.laying ? 1 : 0, belt: Math.min(1, Math.abs(belt.speed) / 8)})); }
