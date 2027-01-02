// Shaking the phone
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.matchMedia ??= () => ({matches: false}); globalThis.screen ??= {orientation: {angle: 0}}; globalThis.window ??= globalThis;
const {felt, forget} = await import('../js/input/shake.js'), {sway} = await import('../js/sim/shake.js'), {step} = await import('../js/sim/machine.js'), {cherries, newCherry, wake} = await import('../js/sim/cherries.js'), {clear, dropCherry, shakeOver} = await import('../js/sim/toppings.js'), {cream} = await import('../js/sim/cream.js'), levers = await import('../js/sim/levers.js'), {EDGE, STEP} = await import('../js/sim/place.js');
let time = 0; const run = (seconds, pull = () => [0, 9.81], check = () => { }) => { let busy; for (let t = 0; t < seconds; t += 1 / 60) { time += 1000 / 60; felt(...pull(t), time); busy = step(1 / 60); check(); } return busy; };
const shaking = hard => t => [hard * 9.81 * Math.sin(t * 25), 9.81];

test('held still, or tilted slowly, nothing moves', () => { run(1); assert.equal(run(1), false); let most = 0; run(4, t => [9.81 * Math.sin(t * .3), 9.81 * Math.cos(t * .3)], () => { most = Math.max(most, Math.abs(sway.x)); }); assert.ok(most < .01, most + ''); });
test('shaken, the scene sways a little, and comes to rest where it was', () => { run(1); let most = 0; run(1, shaking(1.5), () => { most = Math.max(most, Math.abs(sway.x)); }); assert.ok(most > .012 && most < .09, most + ''); assert.equal(run(3), false); assert.deepEqual(sway, {x: 0, y: 0}); });
test('the scene stays behind as the phone goes', () => { forget(); run(.5); let first = 0; run(.1, () => [9.81 * 1.5, 9.81], () => { first ||= Math.abs(sway.x) > .001 ? Math.sign(sway.x) : 0; }); assert.equal(first, -1); run(3); });
test('cherries hop, and everything comes to rest again', () => { clear(); dropCherry(0); run(5); let high = 0; const was = cherries[0].at[1]; run(.6, shaking(2), () => { high = Math.max(high, cherries[0].at[1]); }); assert.ok(high > was + .05, `${was} ${high}`); assert.equal(run(8), false); });
test('a swirl stands up to it', () => { clear(); levers.press(0); run(4); levers.releaseAll(); run(3); const top = () => { let high = 0; for (let i = 0; i < cream.n; i++) high = Math.max(high, cream.at[i * 3 + 1]); return high; }, before = top(); dropCherry(0); shakeOver(); run(2, shaking(1.5)); assert.ok(top() > before - .25, before + ' ' + top()); assert.ok([...cream.at.subarray(0, cream.n * 3)].every(Number.isFinite)); });
test('no cherry balances on the edge of a cone, or on its stand', () => {
  for (const [x, y] of [[.3, EDGE + .2], [-.31, EDGE + .2], [.24, EDGE + .2], [.33, EDGE + .25], [.3, .9], [-.36, .7]]) for (const z of [0, .12, -.15]) { clear(); newCherry([2 * STEP + x, y, z]); run(5); const [{at, rest}] = cherries, out = Math.hypot(at[0] - Math.round(at[0] / STEP) * STEP, at[2]); assert.ok(rest, 'still moving from ' + [x, y, z]); assert.ok(at[1] > EDGE - .1 ? out < .16 : at[1] < .5, `from ${[x, y, z]} to ${at.map(v => v.toFixed(2))}, ${out.toFixed(2)} out`); }
});
test('two cherries share a cone, and a third rolls off', () => { clear(); for (let i = 0; i < 3; i++) { newCherry([2 * STEP + .04 * (i - 1), EDGE + .5, .02]); run(3); } run(4); const high = cherries.filter(c => c.at[1] > EDGE - .1); assert.ok(high.length >= 1 && high.length <= 3, high.length + ''); for (const {at} of high) assert.ok(at[1] > EDGE + .2 || Math.hypot(at[0] - 2 * STEP, at[2]) < .24, at + ''); });
test('cherries that share a cone come to rest, and do not turn on the spot', () => {
  for (const many of [2, 3, 5]) { clear(); for (let i = 0; i < many; i++) newCherry([2 * STEP + .05 * (i - 1), EDGE + .2 + i * .32, .02 * i]); run(12); assert.ok(cherries.every(c => c.rest), many + ' still moving'); const was = cherries.map(c => c.turn + ''); run(3); assert.deepEqual(cherries.map(c => c.turn + ''), was); }
});
test('a cherry that lies on others comes down when they are taken away', () => {
  clear(); for (const [x, y, z] of [[-.15, 1.3, -.08], [.15, 1.3, -.08], [0, 1.3, .15], [0, 1.56, 0]]) newCherry([2 * STEP + x, EDGE - 1.26 + y, z]); run(10); const top = cherries.reduce((a, b) => a.at[1] > b.at[1] ? a : b), high = top.at[1]; assert.ok(top.rest); for (const c of [...cherries]) if (c !== top) { c.at[0] += 3; wake(c); } wake(top); run(5); if (high > EDGE + .2) assert.ok(top.at[1] < high - .1, high + ' ' + top.at[1]); assert.ok(top.rest);
});
