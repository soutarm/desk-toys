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
const size = sound => Math.sqrt(sound.reduce((sum, v) => sum + v * v, 0) / sound.length), late = sound => sound.subarray(sound.length >> 1);
const level = news => size(late(record(news)));
const high = news => size(late(record(news)).map((v, i, all) => i ? v - all[i - 1] : 0));       // the difference between neighbours is mostly the high part
const peak = (news, seconds = 1) => record(news, seconds).reduce((most, v) => Math.max(most, Math.abs(v)), 0);

test('Still water is silent, and moving water is not', () => { assert.ok(level({move: 0, rush: 0}) < .002); assert.ok(level({move: .3}) > .003); });
test('A big slosh is much louder than a gentle rock', () => assert.ok(level({move: .8, rush: .6}) > 2.5 * level({move: .25})));
test('Foam fizzes: it adds a high, fine sound', () => assert.ok(high({move: .3, fizz: .9}) > 4 * high({move: .3, fizz: 0})));
test('Everything at once stays within range', () => assert.ok(peak({move: 1, rush: 1, fizz: 1, glug: 1, knock: 1, plane: 1, jet: 1}) <= 1));
