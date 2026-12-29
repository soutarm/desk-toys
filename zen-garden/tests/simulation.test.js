// The sand behaves like sand, tools stay out of rocks, and the gardener keeps going
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sand from '../js/sim/sand.js';
import * as rocks from '../js/sim/rocks.js';
import {hand, hold, drag, haul, onShaft} from '../js/sim/hand.js';
import {TOOLS, toolCalled} from '../js/sim/tools.js';
import {breeze, blow, startBreeze} from '../js/sim/breeze.js';
import {garden, rakeAhead, letGo, smoothFirst} from '../js/auto/gardener.js';
import {PATTERNS} from '../js/auto/patterns.js';

const fresh = (count = 0, w = 100, h = 216) => { rocks.rocks.length = 0; sand.layFresh(w, h, 4); rocks.setCount(count); };
const at = (x, y) => sand.height[Math.floor(x * sand.K) + Math.floor(y * sand.K) * sand.nx];
const total = () => sand.height.reduce((sum, h) => sum + h, 0);
const still = () => { for (let i = 0; i < 2000 && sand.settle(); i++); };
const rough = () => Math.sqrt(sand.height.reduce((sum, h) => sum + h * h, 0) / sand.height.length);

test('a stroke digs a groove with a ridge each side, and no sand is lost', () => {
  for (const id of ['wide-rake', 'fine-rake', 'stick', 'ball', 'board']) {
    fresh(); const before = total();
    hold(toolCalled(id), 20, 100, 0); drag(80, 100); still();
    assert.ok(Math.abs(total() - before) < 40, `${id}: ${total() - before} of ${sand.nx * sand.ny} cells`);
    if (id === 'stick' || id === 'ball') { const {radius} = TOOLS[toolCalled(id)].groove; assert.ok(at(50, 100) < -.5); assert.ok(at(50, 100 + radius * 1.25) > .1); assert.ok(at(50, 100 - radius * 1.25) > .1); }
  }
});
test('slopes slip until they stand', () => {
  fresh(); for (let y = 80; y < 90; y++) for (let x = 80; x < 90; x++) sand.height[x + y * sand.nx] = 5;
  sand.touched(80, 80, 90, 90); still();
  let steepest = 0; for (let y = 20; y < 160; y++) for (let x = 20; x < 160; x++) steepest = Math.max(steepest, Math.abs(sand.height[x + y * sand.nx] - sand.height[x + 1 + y * sand.nx]) * sand.K);
  assert.ok(steepest < .95, steepest); assert.equal(sand.settle(), 0);
});
test('a new stroke cuts across an old one', () => {
  fresh(); hold(0, 50, 60, Math.PI / 2); drag(50, 140); still();
  hold(1, 20, 100, 0); drag(80, 100); still();
  const row = Array.from({length: 40}, (_, i) => at(45 + i * .25, 101.75)), spread = Math.max(...row) - Math.min(...row);
  assert.ok(spread < .55, 'the old lines are mostly combed out: ' + spread);
});
test('the board levels raked sand', () => {
  fresh(); hold(0, 20, 100, 0); drag(80, 100); still(); const deep = Math.min(...Array.from({length: 60}, (_, i) => at(50, 92 + i * .25)));
  hold(toolCalled('board'), 20, 100, 0); drag(80, 100); still();
  assert.ok(deep < -.4); for (let y = 93; y < 107; y += .5) assert.ok(Math.abs(at(50, y)) < .25, `${y}: ${at(50, y)}`);
});
test('no tool goes through a rock, and one that slides round gets to the other side', () => {
  for (let tool = 0; tool < TOOLS.length; tool++) {
    fresh(1); const [rock] = rocks.rocks; rock.x = 50; rock.y = 100; rocks.follow((x, y) => [x, y], 0);
    hold(tool, 20, 100, 0);
    for (let x = 20; x <= 80; x += .5) { drag(x, 100); assert.ok(!rocks.onRock(hand.x, hand.y, TOOLS[tool].clear - .1), TOOLS[tool].id); }
    assert.ok(Math.hypot(hand.x - 80, hand.y - 100) < .1, TOOLS[tool].id);
  }
});
test('a rake turns to follow its path', () => {
  fresh(); hold(0, 50, 50, 0); for (let a = 0; a <= Math.PI / 2; a += .05) drag(50 + 40 * Math.sin(a), 90 - 40 * Math.cos(a));
  assert.ok(Math.abs(hand.angle - Math.PI / 2) < .35, hand.angle);
});
test('moving a rock leaves a dent, and it cannot be dropped on another or outside', () => {
  fresh(2); const [a, b] = rocks.rocks, {x, y} = a;
  rocks.pickUp(a); assert.ok(at(x, y) < -.5); rocks.carry(a, b.x, b.y); rocks.putDown(a);
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r); rocks.pickUp(a); rocks.carry(a, -50, 900); rocks.putDown(a);
  assert.ok(a.x > 0 && a.y < sand.H);
});
test('rocks come back where they were, whichever way the phone is held', () => {
  fresh(3); const places = rocks.describe(), {x, y} = rocks.rocks[0];
  rocks.layOut(places); assert.ok(Math.hypot(rocks.rocks[0].x - x, rocks.rocks[0].y - y) < .5);
  sand.layFresh(216, 100, 4); rocks.layOut(places); assert.ok(Math.hypot(rocks.rocks[0].x - y, rocks.rocks[0].y - (100 - x)) < .5);
});
test('turning the phone and turning it back gives the same sand', () => {
  fresh(); hold(0, 20, 100, 0); drag(80, 130); const before = sand.height.slice();
  sand.reshape(216, 100, 4, 3); assert.equal(sand.nx, 864); sand.reshape(100, 216, 4, 1);
  assert.ok(sand.height.every((h, i) => h === before[i]));
});
test('the breeze smooths everything', () => {
  fresh(3); for (let y = 20; y < 200; y += 20) { hold(0, 10, y, 0); drag(90, y); } const before = rough();
  startBreeze(); for (let i = 0; i < 600 && blow(1 / 60); i++); assert.equal(breeze.at, -1);
  assert.ok(before > .2 && rough() < .1, `${before} to ${rough()}`);
});
test('every pattern can be raked from end to end, with any number of rocks', async () => {
  for (const [w, h] of [[100, 216], [216, 100]]) for (const count of [0, 3, 7]) {
    fresh(count, w, h);
    for (let tool = 0; tool < TOOLS.length; tool++) for (const pattern of PATTERNS) for (const stroke of pattern(tool)) for (const path of stroke.path()) for (const [x, y] of path) assert.ok(Number.isFinite(x) && Number.isFinite(y));
  }
  fresh(3); await rakeAhead(0); assert.ok(rough() > .15); assert.ok(sand.height.every(Number.isFinite));
});
test('left alone it rakes, moves slowly, rests, smooths and starts again, and picks up after being interrupted', async () => {
  fresh(3); await rakeAhead(3);
  let smoothed = 0, fastest = 0;
  for (let i = 0, was = -1; i < 60 * 240; i++) {
    const {x, y, seen, lift, tool} = hand; garden(1 / 60, 1);
    if (seen > .3 && hand.seen > .3 && tool === hand.tool && !lift) fastest = Math.max(fastest, Math.hypot(hand.x - x, hand.y - y) * 60);
    if (breeze.at >= 0 && was < 0) smoothed++; was = breeze.at; blow(1 / 60); sand.settle();
    if (i === 600 || i === 1500) letGo();
  }
  assert.ok(smoothed >= 1); assert.ok(fastest < 20, fastest); smoothFirst();
});
test('tight turns never throw up piles or pits', () => {
  for (const step of [.35, .7]) for (const tool of [0, 1]) {
    fresh(); hold(tool, 60, 100, Math.PI / 2);
    for (let a = 0; a < 14; a += .08) drag(50 + 10 * Math.cos(a), 100 + 10 * Math.sin(a), false, step);
    still(); assert.ok(sand.height.every(h => Math.abs(h) < 2.6), `${TOOLS[tool].id} ${step}: ${sand.height.reduce((m, h) => Math.max(m, Math.abs(h)), 0)}`);
  }
});
test('left alone, the garden uses the chosen tool, and changes when another is picked', async () => {
  for (let tool = 0; tool < TOOLS.length; tool++) {
    fresh(3); await rakeAhead(3, 0); const used = new Set();
    for (let i = 0; i < 60 * 90; i++) { garden(1 / 60, 2, tool); if (!hand.lift && hand.seen > .9) used.add(hand.tool); blow(1 / 60); sand.settle(); }
    assert.deepEqual([...used], [tool], TOOLS[tool].id); smoothFirst();
  }
});
test('a rake held by its handle trails when pulled, leads when pushed, and never swings right round', () => {
  for (const tool of [0, 1]) {
    const {grip} = TOOLS[tool], pull = (from, to) => { for (let i = 0; i < 80; i++) { const at = t => from.map((v, k) => v + (to[k] - v) * t); haul(...at(i / 80), ...at((i + 1) / 80), grip); } };
    fresh(); hold(tool, 50, 60, Math.PI / 2); pull([50, 60 + grip], [50, 160]); assert.ok(Math.abs(hand.y - (160 - grip)) < .5 && Math.abs(hand.x - 50) < .5);
    pull([50, 160], [52, 80]); assert.ok(hand.y < 80 - grip * .9, 'pushed ahead of the finger');
    pull([52, 80], [98, 80]); assert.ok(Math.hypot(hand.x - 98, hand.y - 80) - grip < .5 && hand.x < 88, 'swings behind the finger');
  }
});
test('the handle can be taken hold of, and the head cannot', () => {
  hold(0, 50, 100, 0); hand.seen = 1;
  assert.equal(onShaft(70, 101), 20); assert.equal(onShaft(50, 100), 0); assert.equal(onShaft(70, 112), 0); hand.seen = 0; assert.equal(onShaft(70, 101), 0);
});
test('a bigger window shows smooth sand at the edges, never a copy of what is there', () => {
  fresh(); for (let y = 10; y < 210; y += 20) { hold(0, -4, y, 0); drag(104, y); } still();
  const before = at(50, 100); sand.reshape(140, 256, 4, 0);
  assert.ok(Math.abs(at(70, 120) - before) < .01, 'what was there stays in the middle');
  for (const [x, y] of [[70, 5], [70, 15], [70, 250], [5, 120], [135, 120]]) assert.ok(Math.abs(at(x, y)) < .25, `${x}, ${y}: ${at(x, y)}`);
});
test('two rocks can lie side by side, but never overlap wherever one is dropped', () => {
  for (let i = 0; i < 150; i++) {
    fresh(2); const [a, b] = rocks.rocks; rocks.pickUp(a); rocks.carry(a, b.x + (i % 7) - 3, b.y + (i % 5) - 2); rocks.putDown(a);
    const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
    assert.ok(gap > 0 && gap < 6, `gap ${gap}`); assert.ok(a.x > 0 && a.x < sand.W && a.y > 0 && a.y < sand.H);
  }
});
