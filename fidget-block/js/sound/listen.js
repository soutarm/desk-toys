// Passes on what has just happened, and how fast the spinner is going, to voice.js
import {spinner} from '../sim/spin.js';
import {listening, tell} from './speaker.js';

export const heard = {};          // the last news sent, for the tests
export function listen(events) { if (listening()) tell(Object.assign(heard, {events, spin: Math.abs(spinner.speed)})); }
