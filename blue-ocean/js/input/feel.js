// What the tank feels like: bumps, a big wave hitting the glass, and the plane passing by. The water rocking by itself is not felt.
import {clamp} from '../config.js';
import {state} from '../state.js';
import {vx, vy, count, W, H, R} from '../sim/fluid.js';
import {PLANES} from '../toys/catalogue.js';
import {buzz, canBuzz} from './buzz.js';

const SKIP = 7, SLAM = 150;       // looks at one bit of liquid in seven. SLAM: how suddenly it has to stop, in units a second each second
export const felt = {slam: 0};    // for the tests
let theirs = 0, speed = 0, rest = 0, beat = 0;

export function feel(dt, hits) {
  if (!canBuzz) return;
  const {boat, plane, tilting, fingers} = state;
  theirs = tilting || fingers.length ? 1.5 : theirs - dt; rest -= dt;
  for (const {kind, hard} of hits) if (kind === 'plane') buzz(18 + 22 * hard, .45 + .55 * hard); else if (theirs > 0 || hard > .2) buzz(12 + 16 * hard, .3 + .5 * hard);

  let x = 0, y = 0; for (let k = 0; k < count; k += SKIP) { x += vx[k]; y += vy[k]; }
  const now = Math.hypot(x, y) * SKIP / Math.max(1, count) / R, slam = felt.slam = (speed - now) / Math.max(dt, .008); speed = now;
  if (theirs > 0) {
    const knock = clamp((boat?.knock || 0) / 160, 0, 1); if (knock > .2 && rest <= 0) { rest = .25; buzz(8 + 12 * knock, .15 + .45 * knock); }
    if (slam > SLAM && rest <= 0) { const hard = clamp((slam - SLAM) / 400, 0, 1); rest = .4; buzz(16 + 16 * hard, .2 + .5 * hard); }
  }

  // a flutter as the plane goes past the middle, faint enough to be hardly there
  const close = plane.flying ? 1 - Math.abs(plane.x - W / 2) / (Math.min(W, H) * .38) : 0;
  if (close > 0) { beat += dt; if (beat > (PLANES[plane.kind].propeller ? .13 : .08)) { beat = 0; buzz(5 + 4 * close, .02 + .14 * close); } }
}
