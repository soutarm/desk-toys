// Numbers shared by several files. Anything used in one place only lives there.


export const clamp = (a, lo, hi) => a < lo ? lo : a > hi ? hi : a;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
