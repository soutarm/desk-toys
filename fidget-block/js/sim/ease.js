// A spring for things that move into place, with a little bounce. Returns true while it is still moving.
export function spring(thing, to, dt, stiff = 900, damp = 34) {
  thing.speed ??= 0;
  for (let left = dt; left > 1e-6; left -= .004) { const t = Math.min(left, .004); thing.speed += ((to - thing.at) * stiff - thing.speed * damp) * t; thing.at += thing.speed * t; }
  if (Math.abs(to - thing.at) < 1e-4 && Math.abs(thing.speed) < 1e-3) { thing.at = to; thing.speed = 0; return false; }
  return true;
}
// Magnetic stops. Near a stop things cling to it, and half way between they jump across.
export const cling = (x, gap, hold) => x - hold * gap / (2 * Math.PI) * Math.sin(2 * Math.PI * x / gap);
