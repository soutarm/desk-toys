// The bowl of cherries and the jar of sprinkles at the front of the desk, and the fingers that take something from them
import {shove} from './cream.js';
import {cherries, drop, newCherry, share, startAt, stepCherries, ROUND} from './cherries.js';
import {note} from './events.js';
import {BOWL, JAR, NOZZLE} from './place.js';
import {sprinkle, sprinkles, startSprinkles, stepSprinkles} from './sprinkles.js';

export const jar = {at: [JAR.x, 0, JAR.z], rock: 0, tip: 0, to: null, shake: 0, by: null};       // rock: how far it rocks from side to side. tip: 0 standing to 1 upside down. to: where a finger wants it. by: which finger has it
const carrying = new Map(), HALF = JAR.high / 2;            // carrying: for each finger, a cherry or the jar
let waiting = 0, auto = 0, tipping = 0, rocking = 0, homeAt = JAR.x;

// How far back a thing is held: over the desk in front, and above the cones in line with them
const backAt = y => { const t = Math.max(0, Math.min(1, (y - .35) / .75)); return BOWL.z * (1 - t) + .06 * t; };
function placeOf([from, way]) { let z = backAt(1), p; for (let k = 0; k < 8; k++) { const t = (z - from[2]) / way[2]; p = from.map((v, i) => v + way[i] * t); z += (backAt(p[1]) - z) * .6; } p[1] = Math.max(.16, Math.min(NOZZLE + .5, p[1])); return p; }
// How far a line of sight passes from a place
function miss([from, way], at) { const d = at.map((v, i) => v - from[i]), t = d[0] * way[0] + d[1] * way[1] + d[2] * way[2]; return Math.hypot(...d.map((v, i) => v - way[i] * t)); }

// What is under a finger: a cherry that lies about, 'jar', 'bowl' or nothing. shifted: how far the belt has gone. least: the smallest thing a finger can find
export function find(sight, shifted, least) {
  const on = c => miss(sight, [c.at[0] + shifted, c.at[1], c.at[2]]), loose = cherries.filter(c => !c.to && on(c) < Math.max(ROUND * 1.1, least * .8)).sort((a, b) => b.at[2] - a.at[2])[0]; if (loose) return loose;
  if (!jar.by && miss(sight, [jar.at[0], jar.at[1] + HALF, jar.at[2]]) < Math.max(.22, least)) return 'jar'; return miss(sight, [BOWL.x, .2, BOWL.z]) < Math.max(BOWL.wide, least) ? 'bowl' : null;
}
// Takes it. Returns whether there was anything
export function take(id, sight, shifted, least) {
  const thing = find(sight, shifted, least), [x, y, z] = placeOf(sight); if (!thing) return false;
  if (thing === 'jar') { jar.by = id; carrying.set(id, jar); jar.to = [x, y, z]; note('tick', 1, .5); return true; }
  if (thing === 'bowl') { carrying.set(id, newCherry([BOWL.x - shifted, .4, BOWL.z], [x - shifted, y, z])); note('pluck', 1, -.4); return true; }
  carrying.set(id, thing); thing.to = [x - shifted, y, z]; thing.rest = false; note('pluck', .7, 0); return true;
}
export const holds = id => carrying.has(id);
export function carry(id, sight, shifted) { const thing = carrying.get(id); if (!thing) return; const [x, y, z] = placeOf(sight); if (thing === jar) { jar.shake += Math.hypot(x - jar.to[0], y - jar.to[1]); jar.to = [x, y, z]; } else thing.to = [x - shifted, y, z]; }
export function letGo(id) {
  const thing = carrying.get(id); if (!carrying.delete(id)) return; if (thing === jar) { jar.to = jar.by = null; return; }
  thing.to = null; for (let k = 0; k < 3; k++) thing.speed[k] = Math.max(-1.6, Math.min(1.6, thing.speed[k] * .5));
}
export const letGoAll = () => { for (const id of [...carrying.keys()]) letGo(id); };
// The same without a finger, for the keyboard and screen readers
export function dropCherry(shifted) { newCherry([-shifted + (Math.random() - .5) * .1, NOZZLE - .35, .05]).speed[1] = -.5; note('pluck', 1, 0); }
export function shakeOver() { auto = 1.2; }

function pour(dt, shifted) {
  const mouth = [jar.at[0] + Math.sin(tipping) * -HALF, jar.at[1] + HALF + Math.cos(tipping) * HALF, jar.at[2]], open = jar.by && jar.tip > .75; waiting += open ? Math.min(9, jar.shake * 42) + 7 * dt : 0; if (jar.shake > .05 && open) note('rattle', Math.min(1, jar.shake * 6), 0); jar.shake = 0;
  if (auto > 0) { auto -= dt; waiting += 55 * dt; mouth[0] = Math.sin(auto * 14) * .3; mouth[1] = NOZZLE - .12; mouth[2] = .1; }
  for (; waiting >= 1; waiting--) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()); sprinkle([mouth[0] - shifted + Math.cos(a) * r * .09, mouth[1] - Math.random() * .08, mouth[2] + Math.sin(a) * r * .09], [Math.cos(a) * r * .75, -.5 - Math.random() * .5, Math.sin(a) * r * .75 + .15]); }
}
// Returns whether anything moves
export function stepToppings(dt, shifted, flowing) {
  if (homeAt !== JAR.x) { if (!jar.to) jar.at[0] += JAR.x - homeAt; homeAt = JAR.x; }          // there is more or less room than before
  const home = [JAR.x, 0, JAR.z], to = jar.to ? [jar.to[0], jar.to[1] - HALF, jar.to[2]] : home, far = Math.hypot(...to.map((v, k) => v - jar.at[k])), ease = 1 - Math.exp(-(jar.to ? 24 : 11) * dt), up = jar.to && jar.to[1] > .75 ? 1 : 0, moving = far > .002 || Math.abs(up - jar.tip) > .002;
  const was = far; for (let k = 0; k < 3; k++) jar.at[k] += (to[k] - jar.at[k]) * ease; jar.tip += (up - jar.tip) * (1 - Math.exp(-9 * dt)); if (!moving && !jar.to) { jar.at = home; jar.tip = 0; } else if (!jar.to && was > .04 && was * (1 - ease) <= .04) note('knock', .4, .4);
  rocking += (-jar.rock * 260 - rocking * 9 + shove[0] * 1.2) * Math.min(dt, .02); jar.rock = Math.max(-.35, Math.min(.35, jar.rock + rocking * Math.min(dt, .02))); const rocks = Math.abs(jar.rock) + Math.abs(rocking) * .1 > .002; if (!rocks) jar.rock = rocking = 0;
  tipping = jar.tip * 2.75; pour(dt, shifted);
  for (const cherry of [...cherries]) if (!cherry.to && cherry.at[1] < .42 && Math.hypot(cherry.at[0] + shifted - BOWL.x, cherry.at[2] - BOWL.z) < BOWL.wide * .95) { drop(cherry); note('knock', .4, -.4); }          // back in the bowl
  const rolling = stepCherries(dt, shifted, flowing), falling = stepSprinkles(dt, shifted, flowing); return moving || rocks || !!jar.to || auto > 0 || rolling || falling;
}
export const tiltOfJar = () => tipping + jar.rock;
// The phone has been shaken. Whatever lies about loose hops, and the jar lets go of some if it is held upside down
export function jolt(x, y, hard) {
  const up = Math.min(1.9, .7 + hard * .6); for (const cherry of cherries) if (!cherry.to && cherry.on) { cherry.rest = false; cherry.calm = 0; cherry.on = ''; cherry.free = .12; cherry.speed[0] += x * .7; cherry.speed[1] = up * (.8 + Math.random() * .4); cherry.speed[2] += Math.random() * .4 - .2; }
  for (const one of sprinkles) if (one.on === 'belt' || one.on === 'desk') { if (Math.random() < .6) { one.on = ''; one.speed = [x * .6 + Math.random() * .4 - .2, up * (.5 + Math.random() * .6), Math.random() * .4 - .2]; } }
  rocking += (x || .5) * 1.4; jar.shake += hard * .25; note('rattle', Math.min(1, hard * .5), 0);
}
export function clear() { for (const cherry of [...cherries]) if (!cherry.to) drop(cherry); sprinkles.length = 0; }
// For keep.js
const short = list => list.map(v => Math.round(v * 100) / 100);
export const keepToppings = () => ({cherries: cherries.filter(c => !c.to).map(({at, turn, on}) => [...short(at), ...short(turn), on === 'desk' ? 1 : 0]), sprinkles: sprinkles.filter(s => s.on).map(({at, along, colour, on}) => [...short(at), ...short(along), colour, on === 'desk' ? 2 : on === 'belt' ? 1 : 0])});
export function bringToppings({cherries: some = [], sprinkles: many = []}, shifted) {
  const fine = (list, size) => Array.isArray(list) ? list.filter(one => Array.isArray(one) && one.length === size && one.every(Number.isFinite)) : [];
  cherries.length = sprinkles.length = 0; for (const one of fine(some, 13)) { const cherry = newCherry(one.slice(0, 3)); cherry.turn = one.slice(3, 12); if (one[12]) cherry.on = 'desk'; }
  for (const one of fine(many, 8).slice(-600)) { sprinkle(one.slice(0, 3), [0, 0, 0]); Object.assign(sprinkles.at(-1), {along: one.slice(3, 6), colour: Math.abs(one[6]) % 6 | 0, on: ['', 'belt', 'desk'][one[7]] || ''}); } startAt(shifted); startSprinkles(shifted); share();
}
