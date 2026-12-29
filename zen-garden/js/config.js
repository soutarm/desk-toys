// Numbers and small helpers shared by several files. Anything used in one place only lives there.
// Lengths are in units: a phone screen is 100 units wide, x runs right and y runs down.

export const REST = 0;                 // height of level sand, in units
export const MAX_ROCKS = 7;

export const clamp = (a, lo, hi) => a < lo ? lo : a > hi ? hi : a;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const between = (a, b) => a + (b - a) * Math.random();
export const turnBetween = (from, to) => { const d = (to - from) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };

// A quick, small random number for roughening sand, much cheaper than Math.random
let seed = 1;
export const crumb = () => (seed = seed * 16807 % 2147483647) / 2147483647;
