import test from 'node:test';
import assert from 'node:assert/strict';
import {Voice} from '../js/sound/voice.js';

const RATE = 48000;
// Plays the same news for a while and returns what comes out of the left side. Things that happen once, such as a knock, are only told once.
function record(news, seconds = 2) {
  const voice = new Voice(RATE), blocks = Math.round(seconds * RATE / 128), all = new Float32Array(blocks * 128);
  voice.hear(news);
  for (let b = 0; b < blocks; b++) { const right = new Float32Array(128); voice.play(all.subarray(b * 128, b * 128 + 128), right); }
  return all;
}
const size = sound => Math.sqrt(sound.reduce((sum, v) => sum + v * v, 0) / sound.length);
const peak = (news, seconds = 1) => record(news, seconds).reduce((most, v) => Math.max(most, Math.abs(v)), 0);

test('It is silent until something happens', () => assert.equal(peak({}), 0));
for (const kind of ['rocker', 'down', 'up', 'pop', 'unpop', 'notch', 'step', 'snap', 'steel', 'part', 'rim', 'land']) test(`${kind} can be heard, and is soon over`, () => {
  const all = record({events: [{kind, hard: 1, at: 0}]}, .5); assert.ok(size(all.subarray(0, RATE * .03)) > .015, 'loud ' + size(all.subarray(0, RATE * .03))); assert.ok(size(all.subarray(RATE * .3)) < .003);
});
test('rolling the ball ticks more softly than a notch', () => { const loud = kind => peak({events: [{kind, hard: 1, at: 0}]}, .2); assert.ok(loud('roll') > .01); assert.ok(loud('roll') < loud('notch')); });
test('the spinner whirs louder the faster it goes', () => assert.ok(size(record({spin: 35}, 1).subarray(RATE / 2)) > 3 * size(record({spin: 6}, 1).subarray(RATE / 2))));
test('everything at once stays within range', () => assert.ok(peak({spin: 42, events: ['snap', 'pop', 'land', 'steel', 'rocker'].map(kind => ({kind}))}, .3) <= 1));
