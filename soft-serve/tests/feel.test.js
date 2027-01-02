// What can be felt and heard
import test from 'node:test';
import assert from 'node:assert/strict';
import {feelOf, strengthOf} from '../js/input/feel.js';
import {Voice} from '../js/sound/voice.js';

const KINDS = ['pull', 'let', 'plop', 'roll', 'dock', 'pluck', 'knock'];
function play(news, seconds) { const voice = new Voice(24000); voice.hear(news); let top = 0, sum = 0, n = 0, end = 0; for (let i = 0; i < 24000 * seconds; i += 128) { const a = new Float32Array(128), b = new Float32Array(128); voice.play(a, b); end = 0; for (const v of a) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); end = Math.max(end, Math.abs(v)); sum += v * v; n++; } } return {top, end, average: Math.sqrt(sum / n)}; }
test('every pulse has a strength, and every gap has none', () => { for (const kind of KINDS) { const feel = feelOf([{kind, hard: 1}]), strong = strengthOf(feel); assert.equal(strong.length, feel.length, kind); strong.forEach((v, i) => assert.equal(v > 0 && v < 256, i % 2 === 0, kind)); } });
for (const kind of KINDS) test(`${kind} can be heard, and is soon over`, () => { const {top, end} = play({events: [{kind}]}, .8); assert.ok(top > .03 && top < 1, top + ''); assert.ok(end < .005, end + ''); });
test('pouring is a soft sound, and stops', () => { const {top, average} = play({pour: 1, laying: 1}, 3); assert.ok(average > .004 && average < .08 && top < .5, `${top} ${average}`); assert.ok(play({pour: 0}, 1).top < 1e-3); });
