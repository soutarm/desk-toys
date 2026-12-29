// Passes each knock on to voice.js
import {takeKnocks} from '../sim/cradle.js';
import {listening, tell} from './speaker.js';

const FRAME = 1 / 60;
export const heard = {};          // the last news sent, for the tests

export function listen() {
  const knocks = takeKnocks(); if (!listening()) return;
  // Frames come at uneven times, so each knock is held back by what is left of its frame. That keeps the beat steady.
  for (const {hard, at, ago} of knocks) tell(Object.assign(heard, {knock: Math.min(1, hard), side: (at * 2 - 1) * .5, wait: Math.max(0, FRAME - ago)}));
}
