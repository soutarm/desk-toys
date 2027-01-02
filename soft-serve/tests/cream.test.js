// The ice cream, the levers and the belt, without drawing anything
import test from 'node:test';
import assert from 'node:assert/strict';
import {STEP as GAP, EDGE, NOZZLE, ROOF, outOf} from '../js/sim/place.js';
import {belt, drag, drop, grab, push} from '../js/sim/belt.js';
import {LINK, MOST, THICK, add, busy, cream, fingers, rebuild, wipe} from '../js/sim/cream.js';
import {takeEvents} from '../js/sim/events.js';
import * as levers from '../js/sim/levers.js';
import {mess, step} from '../js/sim/machine.js';
import {flowing, nozzle} from '../js/sim/pour.js';

const run = (seconds, check = () => { }) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) { busy = step(1 / 60); check(t); } return busy; };
const clean = () => { levers.releaseAll(); fingers.clear(); run(1); cream.n = 0; rebuild(); push(1); run(3); takeEvents(); };
const beads = () => Array.from({length: cream.n}, (_, i) => [cream.at[i * 3] + belt.at, cream.at[i * 3 + 1], cream.at[i * 3 + 2]]);
const pour = (seconds, lever = 0, check) => { levers.press(lever); run(seconds, check); levers.release(); };
const sound = () => { for (const [x, y, z] of beads()) { assert.ok(Number.isFinite(x + y + z)); assert.ok(y > 0 && y < ROOF + .5, 'height ' + y); } };

test('it pours while a lever is held, lands on the cone and comes to rest', () => {
  clean(); pour(3); assert.ok(cream.n > 25); run(.3); assert.equal(flowing(), 0); run(5); assert.equal(busy(), false); assert.equal(run(1), false); sound();
  const on = beads().filter(([x, y, z]) => Math.hypot(x, z) < .55 && y > EDGE - .15).length; assert.ok(on / cream.n > .9, 'on the cone ' + on + '/' + cream.n); assert.ok(takeEvents().some(({kind}) => kind === 'pull'));
});
test('left alone it makes a swirl: wide at the bottom, and no thicker than a cone can hold', () => {
  clean(); pour(4.5); run(5); const wide = (from, to) => Math.max(...beads().filter(([, y]) => y > EDGE + from && y < EDGE + to).map(([x, , z]) => Math.hypot(x, z))); assert.ok(wide(.1, .4) > .2 && wide(0, 1) < .7, wide(.1, .4) + ' ' + wide(0, 1));
});
test('too much of it runs over, and it all stays on the belt or the desk', () => { clean(); pour(18); run(6); sound(); const low = beads().filter(([, y]) => y < EDGE - .2).length; assert.ok(low > 5, 'spilt ' + low); });
test('once the cone is full it pours straight down, and what is too much does not pile up in ribbons', () => { clean(); pour(7); levers.press(0); run(12, () => assert.ok(Math.hypot(nozzle.x, nozzle.z) < .3, 'swings ' + Math.hypot(nozzle.x, nozzle.z))); levers.release(); run(12); sound(); assert.equal(busy(), false); });
const pieces = () => { const list = []; for (let i = 0; i < cream.n; i++) { if (cream.loose[i]) continue; if (!cream.joined[i] || cream.loose[i - 1]) list.push(1); else list[list.length - 1]++; } return list; };
test('left alone, what lands on the cone stays one rope, and its beads stay together', () => {
  clean(); pour(4); run(4); assert.ok(pieces().length <= 2, pieces() + ''); for (let i = 1; i < cream.n; i++) if (cream.joined[i]) assert.ok(Math.hypot(...[0, 1, 2].map(k => cream.at[i * 3 + k] - cream.at[i * 3 - 3 + k])) < LINK * 4, 'bead ' + i);
});
test('a finger breaks it up into lumps, with no short ribbons left, and they stay in a heap', () => {
  const finger = {from: [-belt.at - .6, EDGE + .25, 5], way: [0, 0, -1], moved: [0, 0, 0], pressed: true}; fingers.set(1, finger); for (let i = 0; i < 90; i++) { const d = i % 30 < 15 ? .05 : -.05; finger.from[0] += d; finger.moved[0] += d; step(1 / 60); } fingers.clear(); run(5); sound();
  let lumps = 0; for (let i = 0; i < cream.n; i++) lumps += cream.loose[i]; assert.ok(lumps > 15, 'lumps ' + lumps); for (const long of pieces()) assert.ok(long >= 7, 'ribbon of ' + long); assert.equal(busy(), false);
});
test('what has lost its support falls down', () => { clean(); pour(5); run(4); for (let i = 0; i < cream.n; i++) if (cream.at[i * 3 + 1] < EDGE + .25) cream.at[i * 3 + 2] += 3; rebuild(); const top = () => Math.max(...Array.from({length: cream.n}, (_, i) => Math.abs(cream.at[i * 3 + 2]) < 1 ? cream.at[i * 3 + 1] : 0)), before = top(); const finger = {from: [-belt.at + .9, EDGE - .5, 5], way: [0, 0, -1], moved: [0, 0, 0], pressed: true}; fingers.set(1, finger); run(.3); fingers.clear(); run(4); assert.ok(top() < before - .1, before + ' to ' + top()); });
test('stirring mixes the colours', () => { clean(); levers.press(0, 1); levers.press(2, 2); run(4); levers.releaseAll(); run(3); const finger = {from: [-belt.at, EDGE + .2, 5], way: [0, 0, -1], moved: [0, 0, 0], pressed: true}; fingers.set(1, finger); for (let i = 0; i < 400; i++) { const x = Math.cos(i * .2) * .03, y = Math.sin(i * .2) * .03; finger.from[0] += x; finger.from[1] += y; finger.moved = [x, y, 0]; step(1 / 60); } fingers.clear(); run(4); const seen = new Set(); for (let i = 0; i < cream.n; i++) if (cream.loose[i]) seen.add(Math.round(cream.colours[i * 3] * 8)); assert.ok(seen.size > 2, [...seen] + ''); sound(); });
test('a finger in the way turns the falling rope aside', () => {
  clean(); const finger = {from: [-belt.at - .7, 1.8, 5], way: [0, 0, -1], moved: [0, 0, 0], pressed: true}; fingers.set(1, finger);
  levers.press(0); run(1.2); for (let k = 0; k < 6; k++) { for (let i = 0; i < 24; i++) { finger.from[0] += .055; finger.moved[0] += .055; step(1 / 60); } finger.from[0] -= 24 * .055; run(.35); } levers.release(); fingers.clear(); run(4); const missed = beads().filter(([, y]) => y < EDGE - .2).length; assert.ok(missed > 4, 'missed the cone ' + missed); sound();
});
test('a finger drags what has landed, and nothing else moves', () => {
  clean(); pour(3.5); run(5); const was = beads(), finger = {from: [-belt.at - .5, EDGE + .25, 5], way: [0, 0, -1], moved: [0, 0, 0], pressed: true}; fingers.set(1, finger);
  for (let i = 0; i < 40; i++) { finger.from[0] += .025; finger.moved[0] += .025; step(1 / 60); } fingers.clear(); run(8); sound(); const moved = beads().map(([x, y, z], i) => Math.hypot(x - was[i][0], y - was[i][1], z - was[i][2])); assert.ok(Math.max(...moved) > .25, 'furthest ' + Math.max(...moved)); assert.ok(moved.some(d => d < .01), 'the bottom stays'); assert.equal(busy(), false);
});
test('a tap leaves a lever open, and another shuts it', () => { clean(); levers.stay(1); run(1); assert.ok(flowing() > 0); levers.stay(1); run(1); assert.equal(flowing(), 0); });
test('what is on the belt goes with it, and what is on the desk does not', () => {
  clean(); pour(2); run(4); const on = beads()[3][0]; const d = add(-belt.at, .3, 1.5, [1, 0, 0], true); run(3); assert.equal(cream.still[d], 2); const off = beads()[d][0]; push(1); run(3); assert.ok(Math.abs(beads()[3][0] - on - GAP) < .01); assert.ok(Math.abs(beads()[d][0] - off) < .01);
});
test('the belt can be scrolled back to the first cone with something on it, and no further', () => {
  clean(); const first = belt.at; for (let i = 0; i < 9; i++) { pour(.8); run(2.5); push(1); run(2); } assert.ok(Math.abs(belt.at - first - 9 * GAP) < .01); for (let i = 0; i < 14; i++) push(-1); run(5); assert.ok(Math.abs(belt.at - first) < .01, belt.at - first + '');
});
test('it can be left part way while something pours, and stops at a cone otherwise', () => {
  clean(); levers.press(0); run(.5); grab(); drag(.5); drop(0, true); run(1); assert.ok(Math.abs(belt.at / GAP - Math.round(belt.at / GAP)) > .2); levers.release(); run(6); assert.ok(Math.abs(belt.at / GAP - Math.round(belt.at / GAP)) < .01);
});
test('the oldest goes when there is too much, and it stays quick', () => {
  clean(); for (let i = 0; i < MOST - 100; i++) { add(3 + (i % 40) * .2, .5 + Math.floor(i / 1600) * .2, (Math.floor(i / 40) % 6) * .2 - .5, [1, 0, 0], i % 20 === 0); cream.still[i] = 1; } rebuild();
  const began = performance.now(); levers.press(0); levers.press(1, 1); run(10); const each = (performance.now() - began) / 600; levers.releaseAll(); assert.ok(cream.n <= MOST); assert.ok(each < 5, each + ' ms'); run(3); sound();
});
test('solid things keep it out', () => { for (const [x, y, z] of [[0, 1.2, 0], [.2, .9, 0], [0, .35, .3], [.58, .2, .2], [.5, .02, 1.6]]) { const at = [x, y, z]; assert.ok(outOf(at, THICK, 0) > 0, [x, y, z] + ''); assert.ok(Math.hypot(at[0] - x, at[1] - y, at[2] - z) > 0); } assert.equal(outOf([0, 2, 0], THICK, 0), 0); });
test('it can all be cleaned up at once, even while it pours', () => { clean(); levers.press(0); run(3); wipe(); assert.equal(cream.n, 0); run(1); assert.ok(cream.n > 3); levers.release(); run(3); sound(); });
test('a swirl under the machine melts slowly, and then stops. One that has been moved along does not', () => {
  clean(); pour(4); run(3); const top = () => { let high = 0; for (let i = 0; i < cream.n; i++) high = Math.max(high, cream.at[i * 3 + 1]); return high; }, before = top(); run(8); assert.ok(top() > before - .15, 'too fast: ' + before + ' to ' + top()); run(50); sound(); assert.ok(top() < before - .15, 'too slow: ' + before + ' to ' + top()); run(400); run(1, () => assert.equal(mess.melting, false));
  clean(); pour(4); run(1); push(1); run(4); const kept = top(); run(60); assert.ok(Math.abs(top() - kept) < .02, kept + ' to ' + top());
});
test('a short slow swipe is enough for the next cone, and a tiny one is not', () => { clean(); const from = belt.at; grab(); drag(.34); drop(.2, false); run(3); assert.ok(Math.abs(belt.at - from - GAP) < .01, belt.at - from + ''); grab(); drag(.15); drop(.2, false); run(3); assert.ok(Math.abs(belt.at - from - GAP) < .01); });
