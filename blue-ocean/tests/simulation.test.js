// The liquid and toys, without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAVITY, unwind} from '../js/config.js';
import {settings, state} from '../js/state.js';
import * as fluid from '../js/sim/fluid.js';
import {rockLimit} from '../js/sim/rocking.js';
import {chooseBoat, sail} from '../js/toys/boat.js';
import {countFish, swim} from '../js/toys/fish.js';
import {greeting} from '../js/toys/plane.js';

const run = (seconds, x = 0, y = -1) => {
  const {R} = fluid, gx = x * GRAVITY, gy = y * GRAVITY;
  state.gravity = {x: gx, y: gy};
  for (let i = 0; i < seconds * 60; i++) {
    for (let k = 0; k < 2; k++) fluid.step(1 / 120, gx * R, gy * R);
    if (state.boat) sail(1 / 60, gx, gy);
    swim(1 / 60);
  }
};
const allInside = () => { for (let k = 0; k < fluid.count; k++) if (!(fluid.px[k] >= 1 && fluid.px[k] <= fluid.gW + 1 && fluid.py[k] >= 1 && fluid.py[k] <= fluid.gH + 1)) return false; return true; };

for (const fill of [.25, .5, .75]) test(`a tank set to ${fill * 100}% settles at that level`, () => {
  state.calm = 1; fluid.fillTank(390, 780, fill); run(4);
  let level = 0; while (fluid.wet(fluid.W / 2, 1.5 + level) > .5) level++;
  assert.ok(Math.abs(level / fluid.H - fill) < .04, `it is ${(level / fluid.H * 100).toFixed(0)}% full`);
  assert.ok(allInside());
});

test('turning the page leaves the liquid where it was on the glass', () => {
  fluid.fillTank(390, 780, .5); const n = fluid.count;
  fluid.reshape(780, 390, 1);
  assert.equal(fluid.count, n); assert.ok(allInside());
});

test('quality changes the detail, not the amount', () => {
  fluid.fillTank(390, 780, .5); const before = fluid.count / (fluid.gW * fluid.gH);
  settings.quality = 2; fluid.refine(390, 780);
  assert.ok(Math.abs(fluid.count / (fluid.gW * fluid.gH) - before) < .1);
  settings.quality = 1;
});

test('the boat floats upright and the fish stay in the water', () => {
  fluid.fillTank(390, 780, .5); chooseBoat(2); countFish(5); run(6);
  assert.ok(Math.abs(unwind(state.boat.a)) < .3);
  assert.ok(Math.abs(state.boat.y / fluid.H - .5) < .1);
  assert.ok(state.fish.every(f => f.y < fluid.H * .55));
});

test('rocking never uncovers the floor', () => {
  for (const [w, h] of [[390, 780], [844, 390]]) {
    fluid.fillTank(w, h, .5);
    assert.ok(Math.tan(rockLimit()) * fluid.W / 2 < fluid.H * .5);
  }
});

test('the banner suits the time of day', () => {
  assert.equal(greeting(0, new Date(2026, 0, 5, 9)), 'Good morning');
  assert.equal(greeting(0, new Date(2026, 0, 5, 19)), 'Good evening');
  assert.equal(greeting(1, new Date(2026, 0, 5, 9)), 'Happy Monday');
  assert.equal(greeting(0, new Date(2026, 0, 5, 9), 'Michael'), 'Hello Michael'); assert.equal(greeting(2, new Date(2026, 0, 5, 9), 'Michael'), 'Good morning Michael');
});
