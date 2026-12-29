// Tells a shake from a tilt, a bump or a turn: a shake goes hard one way, then back, several times over
const HARD = .9, BACK_AND_FORTH = 3, SOON = .5, REST = 1.5;      // HARD: in g. SOON: seconds between one jolt and the next. REST: seconds before another shake counts
let rest = null, way = null, jolts = 0, since = 0, quiet = 0, last = 0;

// Give it every reading, in g, and the time in milliseconds. True once for each shake.
export function feelShake(x, y, z, time) {
  const dt = Math.min(.1, Math.max(0, (time - last) / 1000)); last = time; quiet = Math.max(0, quiet - dt); since += dt;
  const now = [x, y, z]; if (!rest) { rest = now; return false; }
  const f = 1 - Math.exp(-dt * 3); rest = rest.map((v, i) => v + (now[i] - v) * f);          // the steady pull of gravity
  const push = now.map((v, i) => v - rest[i]), force = Math.hypot(...push);
  if (since > SOON) { jolts = 0; way = null; }
  if (force < HARD || quiet) return false;
  const next = push.map(v => v / force), turned = way && next[0] * way[0] + next[1] * way[1] + next[2] * way[2] < -.3;
  if (way && !turned) return false;
  way = next; since = 0; if (turned) jolts++;
  if (jolts < BACK_AND_FORTH) return false;
  jolts = 0; way = null; quiet = REST; return true;
}
