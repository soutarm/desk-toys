// Cherries and sprinkles, without drawing anything
import test from 'node:test';
import assert from 'node:assert/strict';
import {belt, push} from '../js/sim/belt.js';
import {MANY, ROUND, cherries} from '../js/sim/cherries.js';
import {cream, wipe} from '../js/sim/cream.js';
import * as levers from '../js/sim/levers.js';
import {step} from '../js/sim/machine.js';
import {BOWL, EDGE, JAR, spread} from '../js/sim/place.js';
import {ALL, sprinkles} from '../js/sim/sprinkles.js';
import {bringToppings, carry, clear, dropCherry, holds, jar, keepToppings, letGo, letGoAll, shakeOver, take} from '../js/sim/toppings.js';

const run = seconds => { let busy; for (let t = 0; t < seconds; t += 1 / 60) busy = step(1 / 60); return busy; };
const clean = () => { levers.releaseAll(); letGoAll(); run(1); wipe(); clear(); push(1); run(3); };
const swirl = () => { clean(); levers.press(0); run(6); levers.release(); run(1); };
const at = (x, y, z) => [[x, y, z + 10], [0, 0, -1]];       // looking straight at a place
const over = one => Math.hypot(one.at[0] + belt.at, one.at[2]);

test('a cherry comes out of the bowl, goes with the finger, and sits on top of a swirl', () => {
  swirl(); assert.ok(take(1, at(BOWL.x, .2, BOWL.z), belt.at, .1)); assert.ok(holds(1)); for (let i = 0; i < 20; i++) { carry(1, at(0, 2.5, .05), belt.at); run(.03); } assert.ok(cherries[0].at[1] > 2.3); letGo(1); assert.ok(!holds(1)); run(1.5);
  const [cherry] = cherries; assert.equal(cherry.on, 'cream'); assert.ok(over(cherry) < .3 && cherry.at[1] > EDGE + .5, cherry.at + '');
});
test('as the swirl melts the cherry comes down with it', () => { const [cherry] = cherries, high = cherry.at[1]; run(60); assert.ok(cherry.at[1] < high - .3, high + ' to ' + cherry.at[1]); assert.ok(cherry.at.every(Number.isFinite)); });
test('a cherry that misses falls on something, rolls and comes to rest. Back over the bowl it is gone', () => {
  clean(); take(1, at(BOWL.x, .2, BOWL.z), belt.at, .1); carry(1, at(.05, 1.2, .1), belt.at); run(1); letGo(1); run(6); assert.equal(cherries.length, 1); assert.ok(cherries[0].rest, cherries[0].on); assert.ok(cherries[0].at[1] >= ROUND * .8, cherries[0].at[1] + '');
  take(2, at(BOWL.x, .2, BOWL.z), belt.at, .1); letGo(2); run(1); assert.equal(cherries.length, 1);
});
test('there are never too many, and the one in hand stays', () => { clean(); take(1, at(BOWL.x, .2, BOWL.z), belt.at, .1); const mine = cherries[0]; for (let i = 0; i < MANY + 5; i++) { dropCherry(belt.at); run(.2); assert.ok(cherries.length <= MANY); } assert.ok(cherries.length > MANY - 4, cherries.length + ''); assert.ok(cherries.includes(mine)); letGo(1); run(6); });
test('the jar tips over above the cones, and shaking it scatters sprinkles that stick. Let go, it hops back', () => {
  swirl(); assert.ok(take(1, at(JAR.x, .2, JAR.z), belt.at, .1)); for (let i = 0; i < 90; i++) { carry(1, at(Math.sin(i) * .25, 2.55, .06), belt.at); run(.017); } assert.ok(jar.tip > .8); letGo(1); run(3); assert.deepEqual(jar.at, [JAR.x, 0, JAR.z]);
  const on = sprinkles.filter(s => s.on === 'cream').length; assert.ok(sprinkles.length > 60, sprinkles.length + ''); assert.ok(on / sprinkles.length > .5, on + ' of ' + sprinkles.length); assert.ok(sprinkles.every(s => s.on)); run(30); assert.ok(sprinkles.every(s => s.at.every(Number.isFinite) && s.at[1] > 0));
});
test('they can be had without a finger too', () => { clean(); shakeOver(); dropCherry(belt.at); run(4); assert.ok(sprinkles.length > 30); assert.equal(cherries.length, 1); });
test('what is on the belt goes with it', () => { swirl(); shakeOver(); run(4); const one = sprinkles.find(s => s.on === 'cream'), x = one.at[0]; push(1); run(3); assert.ok(Math.abs(one.at[0] - x) < .12); });
test('there is a limit to the sprinkles, and it all comes to rest', () => { clean(); for (let i = 0; i < 14; i++) { shakeOver(); run(1.3); } assert.ok(sprinkles.length <= ALL); assert.equal(run(4), false); });
test('it is all there again next time, and nonsense is left out', () => {
  swirl(); shakeOver(); dropCherry(belt.at); run(3); const kept = JSON.parse(JSON.stringify(keepToppings())), many = sprinkles.length; clear(); assert.equal(sprinkles.length + cherries.length, 0); bringToppings(kept, belt.at); assert.equal(sprinkles.length, many); assert.equal(cherries.length, 1); run(2); assert.equal(cherries[0].on, 'cream');
  const stuck = sprinkles.filter(s => s.on === 'cream').length; assert.ok(stuck > many * .5, stuck + ' of ' + many); bringToppings({cherries: [[1, 2]], sprinkles: 'no'}, belt.at); assert.equal(sprinkles.length + cherries.length, 0); bringToppings({}, belt.at);
});
test('in a wide window everything stands further apart, and still works', () => {
  clean(); const narrow = BOWL.x; spread(5); try {
    assert.ok(BOWL.x < narrow - 1 && JAR.x > 1.5 && levers.PLACES[2] > .7); run(1); assert.ok(Math.abs(jar.at[0] - JAR.x) < 1e-6); assert.ok(take(1, at(JAR.x, .2, JAR.z), belt.at, .1)); letGo(1); assert.ok(take(2, at(BOWL.x, .2, BOWL.z), belt.at, .1)); assert.equal(cherries.length, 1); letGo(2); run(1); assert.equal(cherries.length, 0);
  } finally { spread(1.2); } assert.equal(BOWL.x, narrow); run(1); assert.ok(Math.abs(jar.at[0] - JAR.x) < 1e-6);
});
