// Passes on what has just happened, and how fast the spinner is going if it is in front, to voice.js
import {frontSide} from '../sim/block.js';
import {spinner} from '../sim/spin.js';
import {listening, tell} from './speaker.js';

export const heard = {};          // the last news sent, for the tests
export function listen(events) { if (listening()) tell(Object.assign(heard, {events, spin: frontSide().name === 'Spin' ? Math.abs(spinner.speed) : 0})); }
