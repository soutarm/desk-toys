// Paints the parts of a lamp that are not glass: base, cap, and whatever it stands on.
// paintLamp works in the lamp's own units with y up, so the same drawing serves the lamp and its picture in Settings.
import {widthAt} from '../lamps.js';
import {paintNightSky} from './room.js';

const LARGEST = 4096;             // pixels along the longer side

// The outline of a part that has been turned on a lathe. low, high: how far its bottom and top edges curve down in the middle.
export function tracePart(x, outline, low, high) {
  const y0 = outline[0][0], y1 = outline[outline.length - 1][0], n = 40, half = i => widthAt(outline, y0 + (y1 - y0) * i / n), y = i => y0 + (y1 - y0) * i / n;
  x.beginPath(); x.moveTo(-half(0), y0);
  for (let i = 1; i <= n; i++) x.lineTo(-half(i), y(i));
  x.quadraticCurveTo(0, y1 - high * 2, half(n), y1);
  for (let i = n - 1; i >= 0; i--) x.lineTo(half(i), y(i));
  x.quadraticCurveTo(0, y0 - low * 2, -half(0), y0); x.closePath();
}

// Polished metal, across a round part from -1 to 1: one highlight a little left of the middle, fading into shade at both sides
const SHEEN = [[0, '#37324f'], [.06, '#514b6d'], [.2, '#857fa3'], [.31, '#c3bfd8'], [.365, '#f3f2fb'], [.385, '#ffffff'], [.405, '#f3f2fb'], [.47, '#c6c2da'], [.62, '#918baf'], [.8, '#67618a'], [.94, '#463f62'], [1, '#332e49']];
function sheen(x) {
  const g = x.createLinearGradient(-1, 0, 1, 0);
  for (const [at, color] of SHEEN) g.addColorStop(at, color);
  return g;
}

// Painted in thin slices, each as wide as the part is there, so the highlight follows its curves.
// Slopes that face up catch a little more light, and those that face down a little less.
function part(x, outline, low, high) {
  const y0 = outline[0][0] - Math.max(0, low) - 1, y1 = outline[outline.length - 1][0] + Math.max(0, -high) + 1, n = Math.ceil((y1 - y0) * 5), step = (y1 - y0) / n;
  x.save(); tracePart(x, outline, low, high); x.clip();
  const metal = sheen(x);
  for (let i = 0; i < n; i++) {
    const y = y0 + i * step, half = Math.max(widthAt(outline, y), .3), lean = Math.atan(widthAt(outline, y - .6) - widthAt(outline, y + .6)) / 1.57;
    x.save(); x.translate(0, y); x.scale(half * 1.01, step * 1.6); x.fillStyle = metal; x.fillRect(-1.5, 0, 3, 1);
    if (Math.abs(lean) > .01) { x.fillStyle = lean > 0 ? `rgba(255,255,255,${lean * .3})` : `rgba(24,16,48,${-lean * .42})`; x.fillRect(-1.5, 0, 3, 1); }
    x.restore();
  }
  x.restore();
}
// a line round the lamp at a height. bow: how far it curves down in the middle
function ring(x, y, half, bow, color, thick) {
  x.strokeStyle = color; x.lineWidth = thick; x.beginPath(); x.moveTo(-half, y); x.quadraticCurveTo(0, y - bow * 2, half, y); x.stroke();
}

const STANDS = {
  fins(x) {
    for (const way of [-1, 1]) {
      x.save(); x.scale(way, 1); x.beginPath(); x.moveTo(7, 25); x.bezierCurveTo(19, 23, 25, 13, 25, 0); x.lineTo(20.5, 0); x.bezierCurveTo(19.5, 8, 13, 13, 4, 14); x.closePath();
      const g = x.createLinearGradient(5, 20, 25, 0); g.addColorStop(0, '#5b5578'); g.addColorStop(.34, '#a9a4c2'); g.addColorStop(.46, way < 0 ? '#ffffff' : '#cfcbe2'); g.addColorStop(.6, '#a29cbd'); g.addColorStop(1, '#4a4466'); x.fillStyle = g; x.fill(); x.restore();
    }
    x.beginPath(); x.roundRect(-1.8, -1.6, 3.6, 20, 1.2); x.save(); x.scale(1.8, 1); x.fillStyle = sheen(x); x.fill(); x.restore();
  },
  candle(x) {
    part(x, [[0, 20], [2.4, 20], [4, 18.6]], 2, 1.6);
    x.lineCap = 'round';
    for (const way of [-1, 1]) for (const [color, thick, off] of [['#6b6588', 3, 0], ['#f1effa', 1.2, -.5]]) { x.strokeStyle = color; x.lineWidth = thick; x.beginPath(); x.moveTo(way * 16.5 + off, 3); x.quadraticCurveTo(way * 17.5 + off, 18, way * 12.8 + off, 28); x.stroke(); }
    part(x, [[2.6, 6.6], [8, 6.6]], .7, .7);
    const glow = x.createRadialGradient(0, 13, 0, 0, 13, 13); glow.addColorStop(0, '#ffcf6acc'); glow.addColorStop(1, '#ffb03a00'); x.fillStyle = glow; x.fillRect(-14, 0, 28, 27);
    for (const [color, s] of [['#ff9a2e', 1], ['#fff3b8', .55]]) { x.fillStyle = color; x.beginPath(); x.moveTo(0, 8 + 12 * s); x.bezierCurveTo(1.5 * s, 8 + 8 * s, 4 * s, 8 + 5 * s, 3 * s, 8 + 2 * s); x.quadraticCurveTo(0, 8 - 1.5 * s, -3 * s, 8 + 2 * s); x.bezierCurveTo(-4 * s, 8 + 5 * s, -1.5 * s, 8 + 8 * s, 0, 8 + 12 * s); x.fill(); }
  }
};

export function paintLamp(x, {base, cap, stand}) {
  if (stand) STANDS[stand](x);
  const foot = base[0], top = base[base.length - 1], lip = cap[0], round = p => p[1] * .1;
  part(x, base, stand ? round(foot) * .8 : round(foot), round(top));
  ring(x, top[0] - 1.6, widthAt(base, top[0] - 1.6), round(top), '#3b355499', .5); ring(x, top[0] - .3, top[1], round(top), '#ffffffd0', .5);
  part(x, cap, -round(lip), 0);
  ring(x, lip[0] + 1.6, widthAt(cap, lip[0] + 1.6), -round(lip), '#3b355480', .5);
}

// The painted parts for a window. w, h: the canvas in real pixels. sharp: real pixels to a CSS pixel.
export function paintMetal(w, h, sharp, place, lamp) {
  const shrink = Math.min(1, LARGEST / Math.max(w, h)), k = sharp * shrink;
  const canvas = Object.assign(document.createElement('canvas'), {width: Math.round(w * shrink), height: Math.round(h * shrink)});
  const x = canvas.getContext('2d'); x.scale(k, k);
  paintNightSky(x, place);
  // the lamp hides what is behind its glass
  x.translate(place.middle, place.stands); x.scale(place.scale, -place.scale);
  x.save(); x.globalCompositeOperation = 'destination-out'; tracePart(x, lamp.glass, 0, 0); x.fill(); x.restore();
  paintLamp(x, lamp);
  return canvas;
}
