// How a ball is turned, as three rows of three
export const LEVEL = [1, 0, 0, 0, 1, 0, 0, 0, 1];
// The same ball after it has rolled this far across and up
export function rolled(turn, dx, dy, radius) {
  const d = Math.hypot(dx, dy); if (d < 1e-6) return turn;
  const a = d / radius, x = -dy / d, y = dx / d, c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  const r = [c + x * x * k, x * y * k, y * s, x * y * k, c + y * y * k, -x * s, -y * s, x * s, c];
  return [0, 1, 2].flatMap(i => [0, 1, 2].map(j => r[i * 3] * turn[j] + r[i * 3 + 1] * turn[3 + j] + r[i * 3 + 2] * turn[6 + j]));
}
