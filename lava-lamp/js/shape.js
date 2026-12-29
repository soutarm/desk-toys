// How the lamp is cut to fit the window: metal cap along the top, metal base along the bottom, glass in between.
// Sizes are in CSS pixels, from the size of the window.
import {clamp} from './config.js';

export function shapeLamp(w, h) {
  const cap = Math.round(clamp(h * .055, 24, 60)), base = Math.round(clamp(h * .085, 38, 92));
  const bow = Math.round(clamp(w * .03, 10, base * .4));       // how far the round rims curve
  return {cap, base, bow, glass: {width: w, height: h - cap - base + bow, top: cap - bow * .5}};
}
