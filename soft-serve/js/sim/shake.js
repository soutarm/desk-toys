// Shaking the phone shakes the scene, a little. Everything sways on a soft spring, cherries roll and hop, sprinkles that lie about jump, and ice cream that has come loose slides.
// The swirls do not wobble: ice cream is not jelly.
import {rouse, shove} from './cream.js';
import {jolt} from './toppings.js';

const GIVE = 16, STIFF = 190, DAMP = 11, MOST = .1, HARD = .75, AGAIN = .22;       // GIVE: how much it sways for a push. STIFF, DAMP: the spring that brings it back. MOST: how far it can go. HARD: how hard a shake makes things hop, in g, and AGAIN the seconds between two of those
export const sway = {x: 0, y: 0};                           // where the scene is, from where it belongs
let px = 0, py = 0, vx = 0, vy = 0, wait = 0;
// x, y: how hard, to the right and up on the screen, in g
export function push(x, y) { px = Math.max(-2.5, Math.min(2.5, x)); py = Math.max(-2.5, Math.min(2.5, y)); }
// Returns whether it moves
export function stepShake(dt) {
  const hard = Math.hypot(px, py); wait -= dt; if (!hard && !sway.x && !sway.y) return false; shove[0] = px * 5; shove[1] = py * 2.5;
  if (hard > HARD && wait <= 0) { wait = AGAIN; jolt(px, py, hard); rouse(240); }
  for (let left = dt; left > 1e-6; left -= .004) { const t = Math.min(left, .004); vx += (px * GIVE - sway.x * STIFF - vx * DAMP) * t; vy += (py * GIVE - sway.y * STIFF - vy * DAMP) * t; sway.x += vx * t; sway.y += vy * t; }
  const far = Math.hypot(sway.x, sway.y); if (far > MOST) { sway.x *= MOST / far; sway.y *= MOST / far; } const fade = Math.exp(-dt * 14); px *= fade; py *= fade; if (Math.hypot(px, py) < .02) px = py = 0;
  if (!px && !py && far < 4e-4 && Math.hypot(vx, vy) < 4e-3) sway.x = sway.y = vx = vy = shove[0] = shove[1] = 0; return true;
}
