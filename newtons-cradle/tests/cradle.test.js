// The physics: what goes in on one side comes out on the other
import test from 'node:test';
import assert from 'node:assert/strict';
import {balls, setCount, hold, held, letGo, lift, step, movement, takeKnocks, isStill, habits} from '../js/sim/cradle.js';

const DT = 1 / 60, run = (seconds, keep = false, lean = 0, look = () => { }) => { for (let t = 0; t < seconds; t += DT) { step(DT, lean, 1, keep); look(); } };
// Pulls some balls out on the left, or the right if the number is negative, and lets them go
function swing(count, many, keep) {
  setCount(count); const i = many > 0 ? many - 1 : count + many, out = many > 0 ? -.4 : .4;
  hold(i, out); run(1.6); letGo(i); takeKnocks();
}
const reach = (seconds, keep) => { const far = balls.map(() => [0, 0]); run(seconds, keep, 0, () => balls.forEach(({angle}, i) => { far[i][0] = Math.min(far[i][0], angle); far[i][1] = Math.max(far[i][1], angle); })); return far; };

for (const many of [1, 2, 3, 4]) test(`${many} in, ${many} out`, () => {
  swing(5, many); const far = reach(1.05);
  far.forEach(([, right], i) => i >= 5 - many ? assert.ok(right > .33, `ball ${i} reached ${right}`) : assert.ok(right < .09, `ball ${i} moved ${right}`));
});
test('it works the other way too', () => { swing(5, -1); const far = reach(1.05); assert.ok(far[0][0] < -.33); assert.ok(Math.abs(far[2][0]) < .05); });
test('a held ball pushes the ones beyond it along', () => { setCount(5); hold(2, -.4); run(2); for (const i of [0, 1, 2]) assert.ok(Math.abs(balls[i].angle + .4) < .01); assert.ok(Math.abs(balls[3].angle) < .01); });
test('balls never pass through each other', () => { swing(7, 2); run(20, false, 0, () => { for (let i = 0; i < 6; i++) assert.ok(balls[i].angle <= balls[i + 1].angle + .002); }); });
test('left alone it slowly comes to rest', () => { swing(5, 1); const start = movement(); run(20); assert.ok(movement() < start * .8); assert.ok(movement() > start * .02); run(320); assert.ok(isStill(0)); });
for (const many of [1, 2]) test(`auto keeps ${many} swinging cleanly for ten minutes`, () => {
  swing(5, many); run(600, true); const far = reach(3, true);
  assert.ok(far[0][0] < -.33 && far[0][0] > -.45, 'left ' + far[0][0]); assert.ok(far[4][1] > .33 && far[4][1] < .45, 'right ' + far[4][1]);
  assert.ok(Math.abs(far[2][0]) < .06 && far[2][1] < .06, 'middle ' + far[2]);
});
test('auto starts a still cradle by itself', () => { setCount(5); run(6, true); assert.ok(movement() > .5 * (1 - Math.cos(habits.swing))); });
test('it ticks twice for each swing there and back', () => { swing(5, 1); let ticks = 0; run(6, true, 0, () => { ticks += takeKnocks().filter(k => k.hard > .3).length; }); assert.ok(ticks >= 7 && ticks <= 9, 'ticks ' + ticks); });
test('tilting makes them all hang over together', () => { setCount(5); run(200, false, .3); for (const {angle} of balls) assert.ok(Math.abs(angle - .3) < .02, 'angle ' + angle); });
test('taking a ball while the unseen hand is lifting another leaves none hanging', () => {
  setCount(5); lift(); run(.8, true); const up = balls[0].angle; assert.ok(up < -.05); hold(4, .4);
  assert.equal(balls[0].pull, null); run(.15, true); assert.ok(balls[0].angle > up, 'still up at ' + balls[0].angle); letGo(4); assert.ok(!held());
});
