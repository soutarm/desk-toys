import test from 'node:test';
import assert from 'node:assert/strict';
import {Voice} from '../js/sound/voice.js';
import {TOOLS} from '../js/sim/tools.js';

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

test('A still garden is silent', () => assert.ok(level({speed: 0}) < .0005));
test('A quick stroke is louder than a slow one', () => assert.ok(level({speed: .8}) > 2 * level({speed: .08})));
test('The fine rake sounds brighter than the ball', () => {
  const share = tool => high({tool, speed: .6}) / level({tool, speed: .6});
  assert.ok(share('fine-rake') > 1.6 * share('ball'));
});
test('Putting a rock down makes a thud', () => assert.ok(peak({thud: .8}, .3) > .15));
test('Every tool has a sound of its own', () => { for (const {id} of TOOLS) assert.ok(level({tool: id, speed: .5}) > .01, id); });
test('Everything at once stays within range', () => assert.ok(peak({speed: 1, wind: 1, down: 1, thud: 1, scrape: 1, tool: 'ball'}) <= 1));
