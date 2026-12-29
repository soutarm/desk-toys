// Paints the metal cap and base for a window of any size. The glass between them is left see-through.
import {shapeLamp} from '../shape.js';

const LARGEST = 4096;             // pixels along the longer side

// w, h: the canvas in real pixels. sharp: real pixels to a CSS pixel. glow: the colour of the light in the holes.
export function paintMetal(w, h, sharp, glow) {
  const shrink = Math.min(1, LARGEST / Math.max(w, h)), k = sharp * shrink;
  const canvas = Object.assign(document.createElement('canvas'), {width: Math.round(w * shrink), height: Math.round(h * shrink)});
  const x = canvas.getContext('2d'); x.scale(k, k);
  const W = canvas.width / k, H = canvas.height / k, {cap, base, bow} = shapeLamp(W, H);

  const across = stops => { const g = x.createLinearGradient(0, 0, W, 0); stops.forEach(([at, c]) => g.addColorStop(at, c)); return g; };
  const polished = across([[0, '#6d6480'], [.07, '#a79fb8'], [.2, '#fbf9ff'], [.3, '#d8d2e4'], [.5, '#aaa2bd'], [.7, '#c9c2d8'], [.84, '#f1edf8'], [.93, '#a097b3'], [1, '#625a76']]);
  const dark = across([[0, '#4b4260'], [.2, '#a9a1bd'], [.5, '#6f6685'], [.84, '#a39ab8'], [1, '#443b58']]);

  // a band round the lamp between two heights, both curving by the same bow. bend: 1 curves down in the middle, -1 up
  const band = (y0, y1, bend, fill) => {
    x.fillStyle = fill; x.beginPath(); x.moveTo(0, y0);
    x.quadraticCurveTo(W / 2, y0 + 2 * bow * bend, W, y0); x.lineTo(W, y1); x.quadraticCurveTo(W / 2, y1 + 2 * bow * bend, 0, y1); x.fill();
  };
  // the cap, seen from a little below. Its rim is lowest at the sides.
  const c = cap + bow * .5, lip = Math.max(5, cap * .2);
  band(-40, c, -1, polished); band(c - lip, c, -1, dark); band(c - lip, c - lip + 1.6, -1, '#ffffffb0'); band(c - 1.4, c, -1, '#2c1f3f90');
  band(-40, c - lip * 2.2, -1, '#ffffff22');

  // the base, seen from a little above, with a ring of round holes that let the light out
  const b = H - base, rim = Math.max(6, base * .16);
  band(b, H + 60, 1, polished); band(b, b + rim, 1, polished); band(b + rim, b + rim + 2.2, 1, '#3a2c4f80'); band(b, b + 1.6, 1, '#ffffffd0');
  const shade = x.createLinearGradient(0, b + rim, 0, H); shade.addColorStop(0, '#3a285000'); shade.addColorStop(1, '#3a285070'); band(b + rim + 2, H + 60, 1, shade);
  const size = Math.max(3.2, base * .095), n = Math.min(17, Math.round(W / (size * 8)) | 1), row = b + rim + (base - rim - bow) * .46;
  for (let i = 0; i < n; i++) {
    const a = ((i + .5) / n - .5) * Math.PI, u = Math.sin(a), turn = Math.cos(a), px = W / 2 * (1 + u), py = row + bow * (1 - u * u);
    if (turn < .12) continue;
    const disc = (r, fill, dy = 0) => { x.fillStyle = fill; x.beginPath(); x.ellipse(px, py + dy, r * turn, r, 0, 0, 7); x.fill(); };
    disc(size * 1.25, '#ffffffc0', 1); disc(size * 1.2, '#4a3a60'); disc(size, glow); disc(size * .55, '#fffbe0');
  }
  return canvas;
}
