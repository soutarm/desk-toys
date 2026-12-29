// Tells a shake from a turn of the phone: a shake changes its mind, a turn does not

let restX = 0, restY = -1, wayX = 0, wayY = 0, turns = 0, since = 9;

// Give it the pull in g every frame. Returns 0, or how hard a shake was, up to 1.
export function feelShake(dt, x, y) {
  const f = 1 - Math.exp(-dt * 3); restX += (x - restX) * f; restY += (y - restY) * f;
  const dx = x - restX, dy = y - restY, force = Math.hypot(dx, dy);
  since += dt; if (since > .6) { turns = 0; wayX = wayY = 0; }
  if (force < .7) return 0;
  const ux = dx / force, uy = dy / force, way = ux * wayX + uy * wayY;
  if (way < -.3) { turns++; since = 0; wayX = ux; wayY = uy; }
  else if (!wayX && !wayY) { since = 0; wayX = ux; wayY = uy; }
  if (turns < 2) return 0;
  turns = 1;
  return Math.min(1, .45 + force * .35);
}
