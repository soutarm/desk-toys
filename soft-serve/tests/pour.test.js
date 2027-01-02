// Levers, pouring, the swirl and the belt, without drawing anything
import test from 'node:test';
import assert from 'node:assert/strict';
import {KEEP, STEP, belt, push, grab, drag, drop, ready, row} from '../js/sim/belt.js';
import {takeEvents} from '../js/sim/events.js';
import * as levers from '../js/sim/levers.js';
import {step} from '../js/sim/machine.js';
import {EDGE, NOZZLE, cone, falling, flowing, landing, strand} from '../js/sim/pour.js';
import {AROUND, EACH, TALL, WIDE, pack, stripes, unpack} from '../js/sim/swirl.js';

const run = (seconds, check = () => { }) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) { busy = step(1 / 60); check(); } return busy; };
const kinds = () => takeEvents().map(event => event.kind);
const fresh = () => { levers.releaseAll(); run(2); push(1); run(3); belt.right.length = 0; takeEvents(); };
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
const make = (seconds = 1.2, lever = 0) => { levers.press(lever); run(seconds); levers.release(); run(1.2); takeEvents(); return belt.swirl; };
test('a push to the right puts the made cone on the right, and brings an empty one', () => {
  fresh(); const made = make(); push(1); assert.equal(ready(), false); run(3); assert.deepEqual(kinds(), ['roll', 'dock']); assert.equal(belt.swirl.rings, 0); assert.equal(belt.right[0], made); assert.ok(ready()); assert.equal(belt.at, 0);
});
test('a push to the left brings the last one back as it was, to be topped up', () => {
  const made = belt.right[0], {rings, turn} = made, others = belt.right.length; push(-1); run(3); assert.equal(belt.swirl, made); assert.equal(belt.swirl.turn, turn); assert.equal(belt.right.length, others - 1); make(.8, 2); assert.ok(belt.swirl.rings > rings); push(1); run(3); assert.equal(belt.right[0], made);
});
test('only the last three are remembered, and only three wait on the left', () => {
  const all = []; for (let i = 0; i < 5; i++) { all.unshift(make(.6)); push(1); run(3); } assert.deepEqual(belt.right, all.slice(0, KEEP)); const at = row().map(([x]) => Math.round(x / STEP)).sort((a, b) => a - b); assert.deepEqual(at, [-3, -2, -1, 0, 1, 2, 3]);
});
test('an empty cone is not swapped for another, and with nothing made there is nothing to bring back', () => {
  push(1); run(2); assert.equal(belt.right.length, KEEP); belt.right.length = 0; takeEvents(); push(-1); run(2); assert.equal(belt.at, 0); assert.deepEqual(kinds(), ['roll']);
});
test('a made one pushed to the left is not lost', () => { const a = make(.6); push(1); run(3); const b = make(.6); push(-1); run(3); assert.equal(belt.swirl, a); push(1); run(3); assert.equal(belt.swirl, b); assert.equal(belt.right[0], a); });
test('a small drag goes back, a flick carries on, and nothing pours meanwhile', () => {
  const {rings} = belt.swirl; grab(); drag(.2); levers.press(1); run(.5); assert.equal(flowing(), 0); levers.release(); drop(0); run(2); assert.equal(belt.swirl.rings, rings); assert.equal(belt.at, 0);
  grab(); drag(.25); drop(6); run(3); assert.equal(belt.swirl.rings, 0);
});
test('quick pushes one after another never lose the belt', () => { for (let i = 0; i < 14; i++) { if (i % 4 === 0) make(.4); push(i % 3 ? 1 : -1); run(.07 * (i % 4)); } run(4); assert.ok(ready()); assert.equal(belt.at, 0); assert.ok(belt.right.length <= KEEP); });
test('a swirl can be kept as a few numbers and built again', () => {
  while (belt.swirl.rings) { push(1); run(3); } const swirl = make(2.5, 1), text = JSON.stringify(pack(swirl)), again = unpack(JSON.parse(text)); assert.ok(text.length < 40000, text.length + ''); assert.equal(again.rings, swirl.rings);
  for (let i = 0; i < swirl.rings * AROUND * EACH; i++) assert.ok(Math.abs(again.corners[i] - swirl.corners[i]) < .03, i + ''); assert.equal(unpack(pack(unpack(null))).rings, 0); assert.throws(() => unpack({made: 1, out: 0, high: 0, turn: 0, marks: [[1, 2]]}));
});
