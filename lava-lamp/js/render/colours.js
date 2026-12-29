// Turns the two chosen hues into the shades the lamp is painted with
import {mix, clamp} from '../config.js';

const LAMPLIGHT = 48;             // the hue of the bulb. Brightly lit wax and liquid lean towards it.

// hue in degrees, the rest 0 to 1. Returns [red, green, blue], 0 to 1.
export function rgb(hue, saturation, lightness) {
  const a = saturation * Math.min(lightness, 1 - lightness), part = n => { const k = (n + hue / 30) % 12; return lightness - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [part(0), part(8), part(4)];
}
// A hue moved up to `most` degrees towards the lamplight, the short way round
export function warmer(hue, most) {
  const way = ((LAMPLIGHT - hue + 540) % 360) - 180;
  return (hue + clamp(way, -most, most) + 360) % 360;
}

export const waxShades = hue => ({
  deep: rgb(hue - (hue > 20 && hue < 60 ? 8 : 0) + 360, .92, .36),
  middle: rgb(warmer(hue, 6), 1, .54),
  bright: rgb(warmer(hue, 36), 1, .66)
});
// The light: the colour it gives the liquid, and the room around the lamp
export const lightShades = hue => ({
  low: rgb(warmer(hue, 42), .95, .60),
  middle: rgb(hue, .72, .46),
  high: rgb(hue + 352, .70, .27),
  room: rgb(warmer(hue, 8), .9, .62)
});
