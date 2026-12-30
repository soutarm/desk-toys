// The boat meeting the fish and the plane
import test from 'node:test';
import assert from 'node:assert/strict';
import {state} from '../js/state.js';
import * as fluid from '../js/sim/fluid.js';
import {chooseBoat} from '../js/toys/boat.js';
import {countFish} from '../js/toys/fish.js';
import {fly} from '../js/toys/plane.js';
import {bump} from '../js/toys/bumps.js';

fluid.fillTank(390, 780, .5); chooseBoat(2); countFish(1);
const {boat, plane, fish: [fish]} = state;

test('a bump with a fish happens once, and the fish darts off', () => {
  Object.assign(boat, {x: 26, y: 40, a: 0, vx: 60, vy: 0, w: 0}); Object.assign(fish, {x: 30, y: 40, vx: 0, vy: 0});
  const [hit] = bump(1 / 60); assert.equal(hit.kind, 'fish'); assert.ok(hit.hard > .5 && fish.vx > 20 && fish.dart > .5 && fish.dir === 1);
  assert.equal(bump(1 / 60).length, 0);
});
test('drifting alongside a fish is not a bump', () => {
  Object.assign(boat, {vx: 0, vy: 0, w: 0}); Object.assign(fish, {x: 30, vx: 0, vy: 0, met: false, rest: 0}); assert.equal(bump(1 / 60).length, 0);
});
test('a bump with the plane happens once, and the plane steadies itself', () => {
  fish.x = 5; fish.y = 5; Object.assign(plane, {flying: true, size: 7, x: 26, y: 47}); Object.assign(boat, {x: 26, y: 42, vx: 0, vy: 50});
  const [hit] = bump(1 / 60); assert.equal(hit.kind, 'plane'); assert.ok(plane.push > 20); assert.equal(bump(1 / 60).length, 0);
  let most = 0; for (let i = 0; i < 180; i++) { fly(1 / 60); most = Math.max(most, Math.abs(plane.sway)); }
  assert.ok(most > 1.5 && most < 9, 'moved ' + most); assert.ok(Math.abs(plane.sway) < .2, 'left at ' + plane.sway);
});
