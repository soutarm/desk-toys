// Numbers shared by several files. Anything used in one place only lives there.

export const GLASS_AREA = 7000;   // every bottle holds this much, in the simulation's own units, whatever its shape
export const SPACING = 1.8;       // how far apart bits of wax sit, in the same units
export const MAX_WAX = 2400;      // bits of wax: enough for the most wax at the smallest blob size

export const clamp = (a, lo, hi) => a < lo ? lo : a > hi ? hi : a;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
