// Turning the page to suit how the phone is held, without a phone
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {toys} from './stamp.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8'), script = read('js/turn.js');
test('the desk and every toy turn in the same way', () => { for (const toy of toys()) { assert.equal(read(toy + '/js/turn.js'), script, toy); assert.equal(read(toy + '/css/turn.css'), read('css/turn.css'), toy); } });

const SIDES = {up: [0, 9.81, 0], left: [9.81, 0, 0], right: [-9.81, 0, 0], over: [0, -9.81, 0], flat: [0, 1, 9.7]};       // left: turned anticlockwise, so that its right side is up
function phone({touch = true, apple = false, session = {}, local = {}, refuses = false} = {}) {
  const heard = {}, listen = (kind, call) => { (heard[kind] ||= []).push(call); }, shelf = items => ({getItem: key => items[key] ?? null, setItem(key, value) { items[key] = value + ''; }});
  const it = {clock: 0, dataset: {}, session, local, screen: {orientation: {angle: 0, addEventListener: (kind, call) => listen('turned', call)}}};
  const page = {screen: it.screen, navigator: {userAgent: apple ? 'iPhone' : 'Android'}, document: {documentElement: {dataset: it.dataset}}, performance: {now: () => it.clock * 1000}, matchMedia: () => ({matches: touch}), addEventListener: listen, Event, dispatchEvent: () => true, DeviceMotionEvent: refuses ? {requestPermission: async () => 'denied'} : {}, setTimeout, Promise, sessionStorage: shelf(session), localStorage: shelf(local), Math, Set};
  page.window = page; runInNewContext(script, page);
  it.fire = (kind, e = {}) => (heard[kind] || []).forEach(call => call(e));
  it.hold = (side, seconds, shake = 0) => { for (let t = 0; t < seconds; t += 1 / 60) { it.clock += 1 / 60; const [x, y, z] = SIDES[side].map(v => (apple ? -v : v) + shake * (Math.floor(it.clock * 12) % 2 ? 1 : -1)); it.fire('devicemotion', {accelerationIncludingGravity: {x, y, z}}); } return it; };
  it.turnItself = angle => { it.screen.orientation.angle = angle; it.fire('turned'); };
  Object.defineProperty(it, 'turn', {get: () => +(it.dataset.turn || 0)}); it.api = page.deskTurn; return it;
}
test('with auto rotate off, the page follows the phone either way, and back', () => {
  const it = phone().hold('up', 1); assert.equal(it.turn, 0); it.hold('left', 1.6); assert.equal(it.turn, 90); it.hold('right', 1.2); assert.equal(it.turn, 270); it.hold('up', 1.2); assert.equal(it.turn, 0);
});
test('iPhones report it the other way round', () => assert.equal(phone({apple: true}).hold('left', 1.6).turn, 90));
test('a moment on its side is not enough, and nor is lying flat, upside down or being shaken', () => {
  const it = phone().hold('left', .4).hold('up', 1); assert.equal(it.turn, 0); assert.equal(it.hold('over', 2).turn, 0); assert.equal(it.hold('flat', 2).turn, 0);
  assert.equal(it.hold('left', 3, 9).turn, 0); assert.equal(it.hold('left', 2).turn, 90); assert.equal(it.hold('flat', 3).turn, 90);
});
test('it waits while the screen is being touched', () => { const it = phone(); it.fire('pointerdown', {pointerType: 'touch', pointerId: 4}); it.hold('left', 3); assert.equal(it.turn, 0); it.fire('pointerup', {pointerId: 4}); assert.equal(it.hold('left', 1.5).turn, 90); });
test('a phone that turns the page itself is left to do it', () => {
  const it = phone().hold('up', .5).hold('left', .5); it.turnItself(90); assert.equal(it.turn, 0); it.hold('left', 4); assert.equal(it.turn, 0);
  it.hold('up', 1); assert.equal(it.turn, 0, 'too soon'); it.turnItself(0); assert.equal(it.hold('up', 4).turn, 0);
});
test('if both turn, the phone wins', () => { const it = phone().hold('left', 2); assert.equal(it.turn, 90); it.turnItself(90); assert.equal(it.turn, 0); assert.equal(it.hold('left', 4).turn, 0); });
test('a phone locked sideways is turned upright', () => { const it = phone(); it.screen.orientation.angle = 90; it.fire('turned'); assert.equal(it.hold('up', 3).turn, 270); });
test('the next page starts the same way up', () => { const session = {}; phone({session}).hold('left', 2); assert.equal(phone({session}).turn, 90); });
test('it can be switched off, and computers are left alone', async () => {
  assert.equal(phone({local: {'desk-turn': '0'}}).hold('left', 3).turn, 0); assert.equal(phone({touch: false}).hold('left', 3).turn, 0);
  const it = phone().hold('left', 2); await it.api.set(false); assert.equal(it.turn, 0); await it.api.set(true); assert.equal(it.turn, 90); assert.equal(it.local['desk-turn'], '1');
});
test('a browser that says no but sends readings is believed by its readings', async () => {
  const it = phone({refuses: true}); assert.equal(it.api.on, false); assert.equal(await it.api.set(true), false); it.hold('left', 2); assert.equal(it.api.on, true); assert.equal(it.turn, 90);
  await it.api.set(false); assert.equal(await it.api.set(true), true); assert.equal(it.turn, 90);
});
