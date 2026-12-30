// What stands behind the glass. Each scene in scenes/ is painted once, to fit the window. No sea in any of them: the liquid is the sea.
import {reef} from './scenes/reef.js';
import {calm} from './scenes/calm.js';
import {sunset} from './scenes/sunset.js';
import {night} from './scenes/night.js';
import {icebergs} from './scenes/icebergs.js';

// Choices are remembered by position, so add new ones at the end
export const BACKDROPS = [
  {name: 'Reef', paint: reef},
  {name: 'Calm', paint: calm},
  {name: 'Sunset', paint: sunset},
  {name: 'Night', paint: night},
  {name: 'Icebergs', paint: icebergs}
];
const LARGEST = 4096;             // pixels along the longer side

// Returns a canvas in the shape of the window
export function paintBackdrop(kind, w, h) {
  const shrink = Math.min(1, LARGEST / Math.max(w, h)); w = Math.round(w * shrink); h = Math.round(h * shrink);
  const canvas = Object.assign(document.createElement('canvas'), {width: w, height: h});
  const x = canvas.getContext('2d'), m = Math.min(w, h);
  let seed = 7;
  BACKDROPS[kind].paint({
    x, w, h, m,                   // m: the shorter side, for the size of things
    random: () => (seed = seed * 16807 % 2147483647) / 2147483647,       // the same scene every time
    fade(y0, y1, ...colors) { const g = x.createLinearGradient(0, y0, 0, y1); colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c)); return g; },
    glow(a, b, r, color) {        // soft light around a point. color: rgb numbers and how strong
      const g = x.createRadialGradient(a, b, 0, a, b, r); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgb(${color[0]} ${color[1]} ${color[2]} / ${color[3] * (1 - i / 8) ** 2})`);
      x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r);
    },
    place(draw, a, b, size) { x.save(); x.translate(a, b); x.scale(size, size); draw(); x.restore(); },
    land(y, fill, wave) {         // everything below a wavy line. wave(a): how far above y the line is, for a across in units of m
      x.fillStyle = fill; x.beginPath(); x.moveTo(0, h); for (let a = 0; a <= w + 4; a += 4) x.lineTo(a, y - wave(a / m) * m); x.lineTo(w + 4, h); x.closePath(); x.fill();
    }
  });
  return canvas;
}
