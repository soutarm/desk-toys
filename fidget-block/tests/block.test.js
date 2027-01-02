// The sides, and turning the block
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../js/sim/block.js';
import * as click from '../js/sim/click.js';
import * as pop from '../js/sim/pop.js';
import * as spin from '../js/sim/spin.js';
import * as turn from '../js/sim/turn.js';
import * as gears from '../js/sim/gears.js';
import {LEVEL} from '../js/sim/rolling.js';
import * as slide from '../js/sim/slide.js';
import {takeEvents} from '../js/sim/events.js';

const run = (seconds, step = B.step) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) busy = step(1 / 60); return busy; };
const kinds = () => takeEvents().map(e => e.kind);

test('every side can be reached, and four turns come back to the start', () => {
  const seen = []; for (let i = 0; i < 4; i++) { B.rollOver('y', -1); run(2); seen.push(B.frontSide().name); }
  assert.deepEqual(seen, ['Gears', 'Spin', 'Slide', 'Click']);
  B.rollOver('x', 1); run(2); assert.equal(B.frontSide().name, 'Pop'); B.rollOver('x', -1); B.rollOver('x', -1); run(2); assert.equal(B.frontSide().name, 'Turn'); B.rollOver('x', 1); run(2); assert.equal(B.frontSide().name, 'Click');
});
test('hurried turns in mixed directions still land square', () => {
  for (const [way, n] of [['y', 1], ['x', 1], ['x', 1], ['y', -1], ['x', -1], ['y', 1], ['y', 1]]) { B.rollOver(way, n); run(.05); }
  run(3); for (const v of B.facing()) assert.ok(Math.abs(v - Math.round(v)) < 1e-6); assert.equal(B.frontSide(), B.nextSide());
});
test('only the side facing you is heard and felt', () => {
  for (const way of ['y', 'x']) for (let i = 0; i < 4 && B.frontSide().name !== 'Click'; i++) { B.rollOver(way, 1); run(2); }
  assert.equal(B.frontSide().name, 'Click'); takeEvents();
  gears.train.speed = 40; spin.spinner.speed = 20; run(3); assert.deepEqual(kinds(), []); spin.spinner.speed = 0;
});
test('a small drag springs back and a flick carries over', () => {
  const was = B.frontSide(); B.grab('y'); B.drag(.4); B.drop(0); run(2); assert.equal(B.frontSide(), was);
  B.grab('y'); B.drag(.4); B.drop(5); run(2); assert.notEqual(B.frontSide(), was);
});
test('the block goes still when left alone', () => { assert.equal(run(90), false); });
test('the rocker flips, one button springs back and the other stays', () => {
  takeEvents(); assert.ok(click.press(-.4, .2)); click.release(); run(1, click.step); assert.equal(click.rocker.at, 1); assert.deepEqual(kinds(), ['rocker']);
  click.press(-.4, .4); run(1, click.step); click.release(); assert.ok(click.rocker.on, 'the end that is down stays down'); assert.deepEqual(kinds(), []);
  click.press(-.4, -.2); run(2, click.step); click.release(); assert.equal(click.rocker.at, -1); assert.deepEqual(kinds(), ['rocker'], 'once, however long it is held');
  click.press(-.4, -.3); click.move(-.4, .3); click.release(); assert.ok(click.rocker.on, 'rolling a finger across rocks it');
  assert.ok(click.press(.42, .4)); run(.3, click.step); assert.ok(click.buttons[0].at > .9); click.release(); run(1, click.step); assert.equal(click.buttons[0].at, 0);
  click.press(.42, -.4); click.release(); run(1, click.step); assert.ok(click.buttons[1].at > .5); click.press(.42, -.4); click.release(); run(1, click.step); assert.equal(click.buttons[1].at, 0);
  assert.equal(click.press(0, .9), false); click.release();
});
test('one slide pops a row, and popping them all brings them back', () => {
  takeEvents(); pop.press(-.56, .56); for (let x = -.56; x <= .56; x += .04) pop.move(x, .56); pop.release();
  assert.equal(pop.bubbles.filter(b => b.popped).length, 3);
  for (const y of [0, -.56]) { pop.press(-.56, y); for (let x = -.56; x <= .56; x += .04) pop.move(x, y); pop.release(); }
  assert.equal(kinds().filter(k => k === 'pop').length, 9); run(2, pop.step); assert.ok(pop.bubbles.every(b => !b.popped));
});
test('a flicked spinner keeps going for a while, then stops', () => {
  spin.press(.6, 0); for (let a = 0; a < 2; a += .4) { spin.move(.6 * Math.cos(a), .6 * Math.sin(a)); spin.step(1 / 60); } spin.release();
  assert.ok(spin.spinner.speed > 10); run(5, spin.step); assert.ok(spin.spinner.speed > 4); assert.equal(run(60, spin.step), false);
});
test('the dial clicks past each notch and rests in one', () => {
  takeEvents(); turn.press(.5, 0); for (let a = 0; a <= turn.NOTCH * 3.3; a += .02) { turn.move(.5 * Math.cos(a), .5 * Math.sin(a)); turn.step(1 / 60); } turn.release(); run(1, turn.step);
  assert.equal(kinds().length, 3); assert.ok(Math.abs(turn.dial.at - 3 * turn.NOTCH) < 1e-6);
});
test('the ball in the dial clicks on a tap, once', () => {
  takeEvents(); assert.ok(turn.press(.05, .05)); run(.03, turn.step); turn.release(); run(.05, turn.step); assert.ok(turn.ball.at > .4, 'goes in ' + turn.ball.at); run(1, turn.step); assert.equal(turn.ball.at, 0); assert.deepEqual(kinds(), ['down']);
  turn.press(0, 0); run(1, turn.step); assert.ok(turn.ball.at > .95); turn.move(.04, 0); turn.release(); run(1, turn.step); assert.deepEqual(kinds(), ['down', 'up']); assert.equal(turn.ball.turn, LEVEL);
  turn.press(0, 0); run(.3, turn.step); turn.move(.1, 0); run(.3, turn.step); assert.equal(turn.ball.at, 0, 'pressed, then rolled'); turn.release(); run(9, turn.step); assert.deepEqual(kinds().slice(0, 2), ['down', 'up']);
});
test('it rolls under a finger without clicking, and carries on when flicked', () => {
  const dial = turn.dial.at; turn.press(-.2, 0); for (let x = -.2; x < .2; x += .05) { turn.move(x, 0, false, 1 / 60); turn.step(1 / 60); } turn.release(); const then = turn.ball.turn;
  run(.3, turn.step); assert.notEqual(turn.ball.turn, then); assert.equal(run(8, turn.step), false); assert.deepEqual([...new Set(kinds())], ['roll']); assert.equal(turn.dial.at, dial);
  for (const i of [0, 3, 6]) assert.ok(Math.abs(Math.hypot(...turn.ball.turn.slice(i, i + 3)) - 1) < 1e-6);
});
test('a slider clings to a stop, then jumps to the next', () => {
  takeEvents(); slide.press(-slide.GAPS[0], .36); slide.move(-slide.GAPS[0] + slide.GAPS[0] * .3); run(.5, slide.step); assert.ok(slide.sliders[0].at + slide.GAPS[0] < slide.GAPS[0] * .2, 'clings');
  slide.move(-slide.GAPS[0] + slide.GAPS[0] * .7); run(.5, slide.step); assert.ok(slide.sliders[0].at + slide.GAPS[0] > slide.GAPS[0] * .8, 'jumps'); slide.release(); run(1, slide.step);
  assert.deepEqual(kinds(), ['snap']); assert.ok(Math.abs(slide.sliders[0].at) < 1e-6);
});
test('the second slider has twice as many stops', () => {
  assert.equal(slide.STOPS[1], 2 * slide.STOPS[0]); slide.press(-slide.END, -.36); slide.move(-slide.END); run(1, slide.step); takeEvents();
  for (let x = -slide.END; x <= slide.END + .01; x += .01) { slide.move(x); slide.step(1 / 60); } slide.release(); run(1, slide.step);
  assert.deepEqual(kinds(), Array(9).fill('step')); assert.ok(Math.abs(slide.sliders[1].at - slide.END) < 1e-6);
});
const rim = (g, angle, share = .8) => [g.x + Math.cos(angle) * g.r * share, g.y + Math.sin(angle) * g.r * share], rest = () => { run(20, gears.step); Object.assign(gears.train, {at: 0, speed: 0}); run(.1, gears.step); takeEvents(); };
test('the gears fit: neighbours touch, the ends do not, and all are on the block', () => {
  const [l, m, s] = gears.GEARS, apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
  assert.ok(Math.abs(apart(l, m)) < 1e-9 && Math.abs(apart(m, s)) < 1e-9); assert.ok(apart(l, s) > 2 * gears.DEEP, 'ends ' + apart(l, s));
  for (const g of gears.GEARS) assert.ok(Math.max(Math.abs(g.x), Math.abs(g.y)) + g.r + gears.DEEP < .88, 'inside');
});
test('a tooth always meets a gap, however far they have turned', () => {
  const wave = (g, angle) => Math.cos((angle - gears.angleOf(g)) * g.teeth);           // 1 on a tooth, -1 in a gap
  for (const at of [0, .2, .5, 3.3, -7.8]) { gears.train.at = at; for (const [a, b] of [[0, 1], [1, 2]].map(pair => pair.map(i => gears.GEARS[i]))) { const way = Math.atan2(b.y - a.y, b.x - a.x); assert.ok(Math.abs(wave(a, way) + wave(b, way + Math.PI)) < 1e-6, at + ''); } }
  rest();
});
test('turning any gear turns them all, neighbours the other way, with a click for each tooth', () => {
  for (const g of gears.GEARS) {
    rest(); const was = gears.GEARS.map(gears.angleOf); gears.press(...rim(g, 0)); for (let i = 1; i <= 60; i++) { gears.move(...rim(g, i / 60 * Math.PI / 2), false, 1 / 60); gears.step(1 / 60); } for (let i = 0; i < 30; i++) gears.step(1 / 60); gears.release();
    const turned = gears.GEARS.map((other, i) => gears.angleOf(other) - was[i]); assert.ok(Math.sign(turned[0]) === -Math.sign(turned[1]) && Math.sign(turned[1]) === -Math.sign(turned[2]));
    assert.equal(Math.sign(turned[gears.GEARS.indexOf(g)]), 1, 'follows the finger'); assert.ok(Math.abs(kinds().length - g.teeth / 4) <= 1);
  }
});
test('a flick keeps them going, they settle on a tooth, and a tap gives a push', () => {
  rest(); gears.train.speed = 90; assert.equal(run(1, gears.step), true); assert.ok(gears.train.at > 50); assert.equal(run(15, gears.step), false); assert.equal(gears.train.at, Math.round(gears.train.at));
  rest(); gears.press(...rim(gears.GEARS[2], 1)); gears.release(); run(1, gears.step); assert.ok(gears.train.at > 8); rest();
  assert.equal(gears.press(.7, -.75), false, 'beside them'); assert.equal(gears.press(-.8, .8), false);
});

// Two people. a and b are their fingers.
const a = 11, b = 22;
test('two people: a slider each', () => {
  slide.press(slide.sliders[0].at, .36, a); slide.press(slide.sliders[1].at, -.36, b); slide.move(slide.END, 0, false, .016, a); slide.move(-slide.END, 0, false, .016, b); run(1, slide.step);
  assert.ok(slide.sliders[0].at > .6 && slide.sliders[1].at < -.6); slide.release(a); slide.move(0, 0, false, .016, b); run(1, slide.step); assert.ok(slide.sliders[0].at > .6 && Math.abs(slide.sliders[1].at) < .08); slide.release(b);
});
test('two people: pulling the gears opposite ways holds them still', () => {
  rest(); const [l, , m] = gears.GEARS; gears.press(...rim(l, 1), a); gears.press(...rim(m, 1), b);
  for (let i = 1; i <= 30; i++) { gears.move(...rim(l, 1 + i * .01), false, .016, a); gears.move(...rim(m, 1 - i * .01 * l.teeth / m.teeth), false, .016, b); gears.step(.016); } assert.ok(Math.abs(gears.train.at) < .2); gears.release(a); gears.release(b); rest();
});
test('two people: a button is up only when both have let go', () => {
  takeEvents(); click.press(.42, .4, a); click.press(.42, .4, b); click.release(a); run(.3, click.step); assert.ok(click.buttons[0].at > .9); click.release(b); run(1, click.step); assert.equal(click.buttons[0].at, 0);
});
test('two people: both pop bubbles, and one lifting a finger does not stop the other', () => {
  run(3, pop.step); pop.press(-.56, .56, a); pop.press(.56, -.56, b); pop.release(a); pop.move(0, -.56, false, .016, b); assert.equal(pop.bubbles.filter(bubble => bubble.popped).length, 3); pop.release(b);
});
test('two people: one turns the dial while the other presses the ball', () => {
  const from = turn.dial.at; turn.press(.5, 0, a); turn.press(0, 0, b); run(.3, turn.step); for (let t = 0; t <= turn.NOTCH * 4.2; t += .05) turn.move(.5 * Math.cos(t), .5 * Math.sin(t), false, .016, a);
  run(.5, turn.step); assert.ok(turn.ball.at > .9); turn.release(b); turn.release(a); run(1, turn.step); assert.ok(Math.abs(turn.dial.at - from - 4 * turn.NOTCH) < 1e-6);
});
