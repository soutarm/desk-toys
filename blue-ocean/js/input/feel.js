// What the tank feels like: bumps, a big wave hitting the glass, and the plane passing by. The water rocking by itself is not felt.
import {GRAVITY, clamp} from '../config.js';
import {screenAngle} from '../device.js';
import {state} from '../state.js';
import {vx, vy, count, W, H, R} from '../sim/fluid.js';
import {PLANES} from '../toys/catalogue.js';
import {buzz, canBuzz} from './buzz.js';

const SKIP = 7, SLAM = 150;       // looks at one bit of liquid in seven. SLAM: how suddenly it has to stop, in units a second each second
export const felt = {slam: 0};    // for the tests
const TURNED = .7, SETTLES = 2.2;       // how far round the phone has gone for it to be a turn (the cosine of it), and seconds the water then needs
const lately = {x: 0, y: -1}, usual = {x: 0, y: -1}; let calm = 0, jolts = 0;
// Turning the phone round tips all the water to one side, which nobody means to feel. Sloshing and shaking come back to where they were, so they are.
function turning(dt) {
  const a = screenAngle() * Math.PI / 180, {x, y} = state.gravity, size = Math.hypot(x, y) || 1, px = (x * Math.cos(a) + y * Math.sin(a)) / size, py = (y * Math.cos(a) - x * Math.sin(a)) / size;       // in the phone's own directions
  for (const [way, speed] of [[lately, 6], [usual, .7]]) { const f = Math.min(1, dt * speed); way.x += (px - way.x) * f; way.y += (py - way.y) * f; }
  jolts += (Math.abs(size / GRAVITY - 1) - jolts) * Math.min(1, dt * 3); if (jolts > .35) return false;                                    // it is being shaken
  const sizes = Math.hypot(lately.x, lately.y) * Math.hypot(usual.x, usual.y); calm = sizes > .25 && (lately.x * usual.x + lately.y * usual.y) / sizes < TURNED ? SETTLES : calm - dt;
  return calm > 0;
}
let theirs = 0, speed = 0, rest = 0, beat = 0;

export function feel(dt, hits) {
  if (!canBuzz) return;
  const {boat, plane, tilting, fingers} = state;
  theirs = tilting || fingers.length ? 1.5 : theirs - dt; rest -= dt; const quiet = turning(dt) && !fingers.length;
  for (const {kind, hard} of hits) if (kind === 'plane') buzz(18 + 22 * hard, .45 + .55 * hard); else if (!quiet && (theirs > 0 || hard > .2)) buzz(12 + 16 * hard, .3 + .5 * hard);

  let x = 0, y = 0; for (let k = 0; k < count; k += SKIP) { x += vx[k]; y += vy[k]; }
  const now = Math.hypot(x, y) * SKIP / Math.max(1, count) / R, slam = felt.slam = (speed - now) / Math.max(dt, .008); speed = now;
  if (theirs > 0 && !quiet) {
    const knock = clamp((boat?.knock || 0) / 160, 0, 1); if (knock > .2 && rest <= 0) { rest = .25; buzz(8 + 12 * knock, .15 + .45 * knock); }
    if (slam > SLAM && rest <= 0) { const hard = clamp((slam - SLAM) / 400, 0, 1); rest = .4; buzz(16 + 16 * hard, .2 + .5 * hard); }
  }

  // a flutter as the plane goes past the middle, faint enough to be hardly there
  const close = plane.flying ? 1 - Math.abs(plane.x - W / 2) / (Math.min(W, H) * .38) : 0;
  if (close > 0) { beat += dt; if (beat > (PLANES[plane.kind].propeller ? .13 : .08)) { beat = 0; buzz(5 + 4 * close, .02 + .14 * close); } }
}
