// Numbers shared by several files. Anything used in one place only lives there.

export const GRAVITY = 620;       // pull of 1 g, in cells per second squared: slower than life, for a desk toy feel
export const BOAT_SCALE = 0.5;    // boats are described at twice the size they appear
export const MAX_BUBBLES = 650;
export const MAX_FISH = 12;

export const clamp = (a, lo, hi) => a < lo ? lo : a > hi ? hi : a;
export const unwind = a => Math.atan2(Math.sin(a), Math.cos(a));    // any angle, as -180 to 180 degrees
