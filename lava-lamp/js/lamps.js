// The lamps to choose from. Measured in units with y up from the desk, x out from the middle. A lamp is about 100 tall.
//
// glass: the outline of the bottle, as [height, half width] from bottom to top, joined by a smooth curve.
// base, cap: metal parts, each with an outline like the glass. bow: how far the edge that meets the glass curves, for roundness.
// Anything else a lamp stands on is painted by name in render/metal.js.
// Saved choices are remembered by position, so add new lamps at the end.
export const LAMPS = [
  {name: 'Classic', tall: 100, wide: 40,
    glass: [[29, 17.6], [48, 15], [67, 12], [87, 8.8]],
    base: [[0, 18.5], [2, 18.5], [10, 13], [16, 10.5], [22, 13], [31, 18.6]], cap: [[85, 9.6], [100, 7]]},
  {name: 'Rocket', tall: 104, wide: 50, stand: 'fins',
    glass: [[23, 10.5], [32, 15], [45, 18.2], [58, 17.4], [72, 12.6], [84, 8.2]],
    base: [[12, 5], [16, 8], [25, 11.8]], cap: [[82, 9.2], [90, 6.4], [98, 2.6], [104, .5]]},
  {name: 'Column', tall: 100, wide: 40,
    glass: [[14, 16], [40, 16], [66, 16], [92, 16]],
    base: [[0, 19], [2, 19.5], [13, 17.6], [16, 17.6]], cap: [[90, 17.4], [97, 17.4], [100, 14]]},
  {name: 'Candle', tall: 98, wide: 46, stand: 'candle',
    glass: [[29, 12.5], [38, 17.6], [50, 19.6], [63, 16], [77, 9.4], [89, 6]],
    base: [[26, 13.4], [31, 14.4]], cap: [[87, 7], [92, 6], [98, 2]]},
  {name: 'Globe', tall: 100, wide: 80,
    glass: [[16, 17], [22, 25], [32, 33], [44, 37.4], [54, 38.4], [64, 37.4], [76, 32], [85, 23], [90, 14]],
    base: [[0, 25], [2, 25.5], [9, 19], [18, 19.5]], cap: [[87.5, 20], [93, 15], [98, 7], [100, 3]]}
];

// The half width of an outline at a height, on a smooth curve through its points that never overshoots them
export function widthAt(outline, y) {
  const last = outline.length - 1;
  if (y <= outline[0][0]) return outline[0][1];
  if (y >= outline[last][0]) return outline[last][1];
  let i = 0; while (y > outline[i + 1][0]) i++;
  const slope = n => n < 0 || n >= last ? null : (outline[n + 1][1] - outline[n][1]) / (outline[n + 1][0] - outline[n][0]);
  const turn = n => { const a = slope(n - 1), b = slope(n); return a === null ? b : b === null ? a : a * b <= 0 ? 0 : 2 * a * b / (a + b); };
  const [y0, a] = outline[i], [y1, b] = outline[i + 1], h = y1 - y0, t = (y - y0) / h;
  return a * (1 + 2 * t) * (1 - t) ** 2 + turn(i) * h * t * (1 - t) ** 2 + b * t * t * (3 - 2 * t) + turn(i + 1) * h * t * t * (t - 1);
}

// The bottle for the simulation: its size, and its half width at even steps from bottom to top
export const SIDE_STEPS = 64;
export function bottle({glass}) {
  const low = glass[0][0], height = glass[glass.length - 1][0] - low;
  const sides = Array.from({length: SIDE_STEPS + 1}, (_, i) => widthAt(glass, low + height * i / SIDE_STEPS));
  return {width: Math.max(...sides) * 2, height, sides};
}
