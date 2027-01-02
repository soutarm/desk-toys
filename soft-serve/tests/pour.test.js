// Levers, pouring, the swirl and the belt, without drawing anything
import test from 'node:test';
import assert from 'node:assert/strict';
import {belt, push, grab, drag, drop, ready} from '../js/sim/belt.js';
import {takeEvents} from '../js/sim/events.js';
import * as levers from '../js/sim/levers.js';
import {step} from '../js/sim/machine.js';
import {EDGE, NOZZLE, cone, falling, flowing, landing, strand} from '../js/sim/pour.js';
import {AROUND, EACH, TALL, WIDE, stripes} from '../js/sim/swirl.js';

const run = (seconds, check = () => { }) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) { busy = step(1 / 60); check(); } return busy; };
const kinds = () => takeEvents().map(event => event.kind);
const fresh = () => { levers.releaseAll(); run(2); push(1); run(3); takeEvents(); };
const corner = (k, j = 0) => [...belt.swirl.corners.slice((k * AROUND + j) * EACH, (k * AROUND + j + 1) * EACH)];
const reach = () => { let wide = 0, high = -9; for (let k = 0; k < belt.swirl.rings; k++) for (let j = 0; j < AROUND; j++) { const [x, y, z] = corner(k, j); wide = Math.max(wide, Math.hypot(x, z)); high = Math.max(high, y); } return {wide, high}; };

test('a lever pours while it is held, and stops when it is let go', () => {
  levers.press(1); run(1); assert.ok(flowing() > .5); assert.ok(belt.swirl.rings > 10); assert.deepEqual(kinds(), ['pull', 'plop']);
  levers.release(); run(.2); assert.equal(flowing(), 0); run(4); assert.equal(falling(), false); assert.deepEqual(kinds(), ['let']); const {rings} = belt.swirl; assert.equal(run(2), false, 'comes to rest'); assert.equal(belt.swirl.rings, rings);
});
test('it takes a moment to land', () => { fresh(); levers.press(0); run(.2); assert.equal(belt.swirl.rings, 0); assert.ok(strand(belt.swirl, 12).some(([, thick]) => thick > 0)); run(.6); assert.ok(belt.swirl.rings > 0); levers.release(); });
test('pulling further down pours faster, and pushing it back up stops it', () => {
  fresh(); levers.press(0); run(1); const gentle = flowing(); levers.pull(.25); run(.5); assert.ok(flowing() > gentle); levers.pull(-.7); run(.5); assert.equal(flowing(), 0); levers.release();
});
test('a whole swirl fits on the cone and under the nozzle, comes to a point and then stops by itself', () => {
  fresh(); levers.press(0); levers.pull(.3); let gap = 9; run(16, () => { gap = Math.min(gap, NOZZLE - landing(belt.swirl)[1]); }); assert.ok(belt.swirl.full); assert.equal(flowing(), 0);
  const {wide, high} = reach(); assert.ok(wide < WIDE + .18 && wide > WIDE, 'wide ' + wide); assert.ok(high > TALL && EDGE + high < NOZZLE - .05, 'high ' + high); assert.ok(gap > .1); levers.release(); run(1);
  for (let i = 0; i < belt.swirl.rings * AROUND * EACH; i++) assert.ok(Number.isFinite(belt.swirl.corners[i]));
  const last = belt.swirl.rings - 1, [x, , z] = corner(last); assert.ok(Math.hypot(x, z) < .05, 'ends in the middle');
});
test('the rope has no jumps in it', () => {
  fresh(); levers.press(0); run(3); levers.release(); run(1); levers.press(2); run(2); levers.release(); run(1);
  const middle = k => [0, 1, 2].map(i => { let sum = 0; for (let j = 0; j < AROUND; j++) sum += corner(k, j)[i]; return sum / AROUND; });
  for (let k = 1; k < belt.swirl.rings; k++) { const a = middle(k - 1), b = middle(k); assert.ok(Math.hypot(...a.map((v, i) => v - b[i])) < .16, 'ring ' + k); }
});
test('normals point out of the rope', () => { let good = 0, all = 0; for (let k = 20; k < belt.swirl.rings - 20; k += 3) for (let j = 0; j < AROUND; j++) { const c = corner(k, j), o = corner(k, (j + AROUND / 2) % AROUND); all++; if ((c[0] - o[0]) * c[3] + (c[1] - o[1]) * c[4] + (c[2] - o[2]) * c[5] > 0) good++; } assert.ok(good / all > .97, good + '/' + all); });
test('two levers make stripes of both colours, and one makes only its own', () => {
  fresh(); levers.press(0, 1); levers.press(2, 2); run(2); const k = belt.swirl.rings - 4, colours = Array.from({length: AROUND}, (_, j) => corner(k, j).slice(6)); assert.ok(colours.some(c => c[0] > .9) && colours.some(c => c[2] > .9)); assert.ok(colours.every(c => c[1] < .05));
  levers.release(1); run(1.2); const one = corner(belt.swirl.rings - 3, 4); assert.ok(one[8] > .95, one.slice(6) + ''); levers.release(2);
  for (const shares of [[1, 0, 0], [.5, .5, 0], [.3, .3, .4]]) for (let p = 0; p < 1; p += .07) { const sum = stripes(shares, p).reduce((a, b) => a + b); assert.ok(sum > .8 && sum < 1.2, 'sum ' + sum); }
});
test('the cone turns as it fills, and what lands is always on the same side', () => {
  fresh(); levers.press(0); run(1.5); const was = cone.turn; run(.5); assert.ok(was - cone.turn > .5); const {angle} = belt.swirl; assert.ok(Math.abs(Math.sin(angle + cone.turn - .7)) < .01); levers.release();
});
test('a push either way brings a fresh cone', () => {
  for (const way of [1, -1]) { levers.press(0); run(1.5); levers.release(); run(1); assert.ok(belt.swirl.rings); takeEvents(); push(way); assert.equal(ready(), false); run(3); assert.equal(belt.swirl.rings, 0); assert.ok(ready()); assert.deepEqual(kinds(), ['roll', 'dock']); assert.equal(belt.at, 0); }
});
test('a small drag goes back, a flick carries on, and nothing pours meanwhile', () => {
  levers.press(0); run(1.5); levers.release(); run(1); const {rings} = belt.swirl; grab(); drag(.3); levers.press(1); run(.5); assert.equal(flowing(), 0); levers.release(); drop(0); run(2); assert.equal(belt.swirl.rings, rings); assert.equal(belt.at, 0);
  grab(); drag(-.4); drop(-6); run(3); assert.equal(belt.swirl.rings, 0);
});
test('quick pushes one after another never lose the belt', () => { for (let i = 0; i < 12; i++) { push(i % 3 ? 1 : -1); run(.07 * (i % 4)); } run(4); assert.ok(ready()); assert.equal(belt.at, 0); assert.equal(belt.swirl.rings, 0); });
