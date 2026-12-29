// The wax, without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import * as wax from '../js/sim/wax.js';
import {blobs} from '../js/sim/blobs.js';
import {LAMPS, bottle, widthAt} from '../js/lamps.js';
import {layOut} from '../js/layout.js';
import {feelShake} from '../js/input/shake.js';

// The same lamp every time
let seed = 1; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const light = (lamp = LAMPS[0], amount = .24, size = 1) => { seed = 1; wax.fillLamp(bottle(lamp), amount, size); };
const run = (seconds, x = 0, y = -1, each) => { for (let i = 0; i < seconds * 60; i++) { wax.step(1 / 60, x, y, 1); each?.(i); } };
const bits = () => Array.from({length: wax.count}, (_, k) => k), mean = values => values.reduce((a, b) => a + b, 0) / values.length;
const allInside = () => bits().every(k => Math.abs(wax.px[k] - wax.W / 2) <= wax.sideAt(wax.py[k]) && wax.py[k] >= 0 && wax.py[k] <= wax.H && wax.heat[k] >= 0 && wax.heat[k] <= 1);
const afloat = () => blobs.slice(1).filter(b => b.size).length;

for (const lamp of LAMPS) test(`the ${lamp.name} lamp keeps going, and its wax stays in the glass`, () => {
  light(lamp); const n = wax.count, seen = []; let bare = 0;
  run(90, 0, -1, i => {
    if (i % 60) return;
    const share = (low, high) => bits().filter(k => wax.py[k] >= low * wax.H && wax.py[k] < high * wax.H).length / n;
    seen.push(share(.5, 2)); if (share(0, .15) < .05) bare++;
    assert.ok(allInside());
  });
  assert.equal(wax.count, n);
  assert.ok(mean(seen) > .12 && mean(seen) < .7, `on average ${(mean(seen) * 100).toFixed(0)}% of the wax is in the top half`);
  assert.ok(Math.max(...seen) - Math.min(...seen) > .15, 'wax goes up and comes down');
  assert.ok(bare < 9, `no wax at the bottom for ${bare} of 90 seconds`);
});

test('every lamp stands inside the window, clear of its edges', () => {
  for (const [w, h] of [[320, 568], [390, 780], [780, 360], [844, 390], [1280, 800], [1920, 1000]]) for (const lamp of LAMPS) {
    const {stands, scale, glass, desk} = layOut(w, h, lamp);
    assert.ok(stands < h && stands - lamp.tall * scale > 0 && lamp.wide * scale < w, `${lamp.name} at ${w} by ${h}`);
    assert.ok(desk < stands && glass.top > 0 && glass.top + glass.height < stands);
  }
});

test('the metal covers both ends of the glass, and outlines never overshoot', () => {
  for (const {name, glass, base, cap, wide} of LAMPS) {
    const low = glass[0], high = glass[glass.length - 1], rim = base[base.length - 1];
    assert.ok(rim[0] > low[0] && rim[1] > widthAt(glass, rim[0]) - .5, `${name}: base`); assert.ok(cap[0][0] < high[0] && cap[0][1] > widthAt(glass, cap[0][0]), `${name}: cap`);
    for (let y = low[0]; y < high[0]; y++) assert.ok(widthAt(glass, y) * 2 <= wide + .01);
  }
});

test('there are blobs from the first moment, and hot ones rise while cool ones sink', () => {
  light(); assert.ok(afloat() >= 4);
  const start = blobs.slice(1, 5).map(b => ({...b})); run(2);
  const hot = start.findIndex(b => b.heat > .8), cool = start.findIndex(b => b.heat < .48);
  assert.ok(blobs[hot + 1].y > start[hot].y + 5); assert.ok(blobs[cool + 1].y < start[cool].y);
});

test('tilting moves the wax to the low side', () => {
  const middle = lean => { light(); run(8, lean, -Math.sqrt(1 - lean * lean)); return mean(bits().map(k => wax.px[k] / wax.W)); };
  const left = middle(-.6), right = middle(.6);
  assert.ok(right > .56 && left < .44, `left ${left.toFixed(2)}, right ${right.toFixed(2)}`);
});

test('a phone lying flat still runs the lamp', () => {
  light(); run(20, 0, 0); assert.ok(allInside());
  assert.ok(mean(bits().map(k => wax.py[k] / wax.H)) < .7); assert.ok(afloat() >= 1);
});

test('a shake breaks the wax up, and it gathers again', () => {
  light(); run(5); const before = afloat();
  wax.shake(1); run(.5); const after = afloat(); assert.ok(after > before * 3, `${before} blobs, then ${after}`); assert.ok(allInside());
  run(60); assert.ok(afloat() < after / 2, `${afloat()} a minute later`);
});

test('a finger pushes and warms the wax', () => {
  light(); const b = {...blobs[2]};
  const near = bits().filter(k => Math.hypot(wax.px[k] - b.x, wax.py[k] - b.y) < 6), warmth = () => mean(near.map(k => wax.heat[k])), was = warmth();
  for (let i = 0; i < 20; i++) { wax.touch(1 / 60, b.x, b.y, 30, 0); wax.step(1 / 60, 0, -1, 1); }
  assert.ok(mean(near.map(k => wax.px[k])) > b.x + 2); assert.ok(warmth() > was);
});

test('the amount of wax and the blob size can be changed while it runs', () => {
  light();
  for (const [amount, size] of [[.36, 1], [.1, 1], [.24, .75], [.24, 1.5]]) {
    wax.resize(bottle(LAMPS[0]), size);
    run(8, 0, -1, () => wax.setAmount(amount));
    assert.equal(wax.count, wax.bitsFor(amount)); assert.ok(allInside());
  }
});

test('a shake is not mistaken for a turn of the phone', () => {
  const feel = pull => { let most = 0; for (let i = 0; i < 90; i++) most = Math.max(most, feelShake(1 / 60, ...pull(i / 60))); return most; };
  assert.equal(feel(() => [0, -1]), 0);
  assert.equal(feel(t => { const a = Math.min(1, t / .25) * Math.PI / 2; return [Math.sin(a), -Math.cos(a)]; }), 0);
  feel(() => [0, -1]);
  assert.ok(feel(t => [Math.sin(t * 28) * 2, -1]) > .4);
});
