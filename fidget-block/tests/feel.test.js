// The buzz
import test from 'node:test';
import assert from 'node:assert/strict';
import {feelOf, next} from '../js/input/feel.js';

const KINDS = ['rocker', 'down', 'up', 'pop', 'unpop', 'notch', 'step', 'roll', 'snap', 'steel', 'part', 'land', 'arm'];
test('no two things feel the same', () => assert.equal(new Set(KINDS.map(kind => feelOf([{kind, hard: 1}]).join())).size, KINDS.length));
test('of several things at once, the biggest is felt', () => assert.deepEqual(feelOf([{kind: 'arm', hard: 1}, {kind: 'snap', hard: 1}, {kind: 'notch', hard: 1}]), feelOf([{kind: 'snap', hard: 1}])));
test('a tick does not cut a snap short, but another snap starts afresh', () => {
  assert.ok(next([{kind: 'snap', hard: 1}], 1000)); assert.equal(next([{kind: 'notch', hard: 1}], 1020), null); assert.ok(next([{kind: 'snap', hard: 1}], 1030)); assert.ok(next([{kind: 'notch', hard: 1}], 1200));
});
test('nothing happening is not felt', () => assert.equal(next([], 5000), null));
