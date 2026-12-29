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

test('It is silent until something knocks', () => assert.equal(peak({}), 0));
test('A hard knock is much louder than a soft one', () => assert.ok(peak({knock: 1}) > 4 * peak({knock: .2})));
test('A knock is short, not a bell', () => { const all = record({knock: 1}, .5); assert.ok(size(all.subarray(RATE * .15)) < .05 * size(all.subarray(0, RATE * .03))); });
test('It comes when it was asked to', () => { const all = record({knock: 1, wait: .1}, .3); assert.ok(size(all.subarray(0, RATE * .095)) === 0); assert.ok(size(all.subarray(RATE * .1, RATE * .12)) > .05); });
test('Knocks on top of each other stay within range', () => { const voice = new Voice(RATE), left = new Float32Array(128); for (let i = 0; i < 9; i++) voice.hear({knock: 1}); voice.play(left, new Float32Array(128)); assert.ok(Math.max(...left.map(Math.abs)) <= 1); });
