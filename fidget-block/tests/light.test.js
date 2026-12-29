// The light stays put in the room while the phone moves
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ??= () => ({matches: false}); globalThis.screen ??= {orientation: {angle: 0}}; globalThis.window ??= globalThis;
const {turned, leaned, follow, lightFrom} = await import('../js/input/light.js');
let time = 0;
const still = seconds => { for (let t = 0; t < seconds; t += 1 / 60) follow(1 / 60, true); };
const reset = () => { for (let i = 0; i < 120; i++) follow(1 / 60, false); time += 5000; };
const near = (a, b, why) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < .06, `${why}: ${a.map(n => n.toFixed(2))}`));
function move(from, to) { for (let i = 0; i <= 30; i++) { time += 16; turned(...from.map((v, k) => v + (to[k] - v) * i / 30), time); follow(1 / 60, true); } still(.4); }

test('untouched, the light is where it was set', () => near(lightFrom([.3, .4, .5]), [.3, .4, .5], 'same'));
test('right side down: a light overhead moves to the left, half as far again as the phone', () => { reset(); move([0, 0, 0], [0, 0, 20]); near(lightFrom([0, 0, 1]), [-Math.sin(Math.PI / 6), 0, Math.cos(Math.PI / 6)], 'left'); });
test('top up: a light overhead moves towards the top', () => { reset(); move([0, 0, 0], [0, 20, 0]); near(lightFrom([0, 0, 1]), [0, .5, .87], 'top'); });
test('turned to the left on a table: a light from the top goes to the right', () => { reset(); move([350, 0, 0], [370, 0, 0]); near(lightFrom([0, 1, 0]), [.5, .87, 0], 'right'); });
test('held upright it works the same', () => { reset(); move([40, 80, 0], [40, 60, 0]); near(lightFrom([0, 0, 1]), [0, -.5, .87], 'down'); });
test('it never swings round behind', () => { reset(); move([0, 0, 0], [0, 0, 85]); assert.ok(lightFrom([0, 0, 1])[2] > .45); });
test('it drifts back when the phone is kept still, and at once when switched off', () => { reset(); move([0, 0, 0], [0, 0, 20]); still(120); near(lightFrom([0, 0, 1]), [0, 0, 1], 'home'); move([0, 0, 0], [0, 0, 20]); reset(); near(lightFrom([0, 0, 1]), [0, 0, 1], 'off'); });
test('gravity alone is enough for tilting, whichever sign it has', () => {
  for (const sign of [1, -1]) { reset(); for (let i = 0; i <= 90; i++) { const a = Math.min(i, 30) / 30 * 20 * Math.PI / 180; time += 16; leaned(-sign * 9.8 * Math.sin(a), 0, sign * 9.8 * Math.cos(a), time); follow(1 / 60, true); } still(.4); const [x] = lightFrom([0, 0, 1]); assert.ok(x < -.4 && x > -.56, 'x ' + x); }
});
