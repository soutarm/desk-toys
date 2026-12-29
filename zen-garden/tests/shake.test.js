// Shaking the garden clears it, and nothing gentler does
import test from 'node:test';
import assert from 'node:assert/strict';
import {feelShake} from '../js/input/shake.js';
import * as sand from '../js/sim/sand.js';
import {blow, shakeFlat} from '../js/sim/breeze.js';
import {hands, withHand, hold, drag} from '../js/sim/hand.js';

let time = 0;
// Plays readings for a while, 60 a second, and counts the shakes
function feel(seconds, reading) { let count = 0; for (let t = 0; t < seconds; t += 1 / 60) { time += 1000 / 60; if (feelShake(...reading(t), time)) count++; } return count; }
const flat = () => [0, 0, 1];
test('a firm shake counts once, flat or upright', () => {
  feel(2, flat); assert.equal(feel(1, t => [1.8 * Math.sin(t * 25), 0, 1]), 1); feel(3, flat); feel(3, () => [0, 1, 0]); assert.equal(feel(1, t => [0, 1 + 1.8 * Math.sin(t * 25), 0]), 1);
});
test('a tilt, a bump, a walk and a trembling hand do not', () => {
  feel(3, flat); assert.equal(feel(2, t => [Math.sin(Math.min(t, .4) * 3.9), 0, Math.cos(Math.min(t, .4) * 3.9)]), 0, 'tilt'); feel(3, flat);
  assert.equal(feel(1, t => [0, 0, t > .3 && t < .36 ? 3 : 1]), 0, 'bump'); assert.equal(feel(8, t => [0, .3 * Math.sin(t * 12), 1 + .5 * Math.sin(t * 12)]), 0, 'walk'); assert.equal(feel(4, t => [.1 * Math.sin(t * 60), 0, 1]), 0, 'tremble');
});
test('the sand falls flat in under a second', () => {
  sand.layFresh(100, 200, 3); hold(0, 20, 60); for (let x = 20; x < 80; x++) drag(x, 60 + x);
  const rough = () => sand.height.reduce((sum, h, i) => sum + Math.abs(h - sand.bed[i]), 0); assert.ok(rough() > 100); shakeFlat(); for (let i = 0; i < 55; i++) blow(1 / 60); assert.ok(rough() < 1e-3); assert.equal(blow(1 / 60), false);
});
test('two people rake at once without disturbing each other', () => {
  sand.layFresh(100, 200, 3); const [a, b] = hands; withHand(a, () => hold(0, 20, 50, 0)); withHand(b, () => hold(0, 80, 150, 0));
  for (let i = 0; i <= 50; i++) { withHand(a, () => drag(20 + i, 50)); withHand(b, () => drag(80 - i, 150)); }
  assert.ok(Math.abs(a.x - 70) < .1 && Math.abs(a.y - 50) < .1); assert.ok(Math.abs(b.x - 30) < .1 && Math.abs(b.y - 150) < .1);
});
