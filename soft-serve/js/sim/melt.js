// Melting. Ice cream that has come to rest still sinks very slowly, and spreads to the sides where it is pressed together. What sinks over the edge of the cone drips off, and a heap on the table turns into a flat pool.
// Only what is under the machine melts, so that cones that have been moved along stay as they were made.
import {cream, fingers, near, release, settle} from './cream.js';
import {STEP, outOf} from './place.js';

const WAIT = 3, EVERY = 3, SINK = .011, ROPE = .003, TIGHT = .16, TOO_SLOW = .0014, ENOUGH = .0006, LAST = 480;       // WAIT: seconds after pouring before it starts. EVERY: how many pictures go by between steps. SINK: how fast loose ice cream sinks, and ROPE: how fast a swirl does. TIGHT: how close beads have to be to push each other away. TOO_SLOW: when a bead stays where it is. ENOUGH: when all of it together has melted as far as it will go. LAST: seconds after which it stops in any case, if nobody touches it, to save the battery
const spot = [0, 0, 0]; let since = 0, alone = 0, turn = 0, time = 0, left = 0, seen = -1;
// Returns whether anything has moved. shifted: how far the belt has gone
export function melt(dt, shifted, pouring) {
  since = pouring ? 0 : since + dt; alone = pouring || fingers.size ? 0 : alone + dt; time += dt; if (pouring || since < WAIT || alone > LAST || ++turn % EVERY) return false;
  const h = Math.min(time, .1); time = 0; if (cream.changes !== seen) { seen = cream.changes; left = 40; } if (left <= 0) return false; left--; let some = false, all = 0, under = 0;
  const {n, at, still, loose} = cream, soft = Math.min(1, (since - WAIT) / 4);
  for (let i = 0; i < n; i++) {
    if (!still[i]) continue; const a = i * 3, away = Math.abs(at[a] + shifted) / STEP, share = Math.min(1, (.78 - away) * 5) * soft; if (share <= 0) continue; under++;
    let x = 0, y = -(loose[i] ? SINK : ROPE) * h, z = 0; const firm = loose[i] ? .16 : .12;
    near(i, TIGHT, (j, dx, dy, dz, d) => { if (!loose[i] && !loose[j] && Math.abs(i - j) < 3) return; const k = (TIGHT - d) / d * firm; x += dx * k; y += dy * k; z += dz * k; });
    y = Math.min(y, 0); const most = (loose[i] ? .05 : .02) * h, far = Math.hypot(x, y, z), k = share * (far > most ? most / far : 1); spot[0] = at[a] + x * k; spot[1] = at[a + 1] + y * k; spot[2] = at[a + 2] + z * k; outOf(spot, .128, shifted);
    const moved = Math.hypot(spot[0] - at[a], spot[1] - at[a + 1], spot[2] - at[a + 2]); if (moved < TOO_SLOW * h) continue; if (moved > .02) { const s = .02 / moved; for (let c = 0; c < 3; c++) spot[c] = at[a + c] + (spot[c] - at[a + c]) * s; }
    some = true; all += moved; settle(i, spot); release(i);
  }
  if (all > ENOUGH * h * under * soft) left = 40; return some;
}
