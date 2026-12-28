// The backdrop: a pale cartoon sky fading down to a sandy floor with a reef garden. No sea in it: the liquid is the sea.
import {getImage} from './images.js';

// size: how many units a picture covers. base: how far down it the placing point is. As in tools/draw-toys/backdrop.js.
const PLANT = {size: 1.8, base: .78}, MIDDLE = {base: .5};
const SUN = {file: 'sun', size: 4, ...MIDDLE}, CLOUD = {file: 'cloud', size: 3.2, ...MIDDLE};
const STARS = [{file: 'starfish-orange', size: .6, ...MIDDLE}, {file: 'starfish-yellow', size: .6, ...MIDDLE}];
const PLANTS = [
  {file: 'seaweed-green', scale: 1.15, ...PLANT}, {file: 'coral-pink', scale: .85, ...PLANT},
  {file: 'brain-coral-yellow', scale: .85, ...PLANT}, {file: 'seaweed-lime', scale: .9, ...PLANT},
  {file: 'tube-coral', scale: .75, ...PLANT}, {file: 'coral-orange', scale: .95, ...PLANT},
  {file: 'seaweed-teal', scale: 1.3, ...PLANT}, {file: 'brain-coral-pink', scale: .65, ...PLANT}
];
const path = part => `images/backdrop/${part.file}.png`;
export const BACKDROP_IMAGES = [SUN, CLOUD, ...STARS, ...PLANTS].map(path);

// Returns a canvas in the shape of the window
export function paintBackdrop(w, h) {
  const shrink = Math.min(1, 1800 / Math.max(w, h)); w = Math.round(w * shrink); h = Math.round(h * shrink);
  const canvas = Object.assign(document.createElement('canvas'), {width: w, height: h});
  const x = canvas.getContext('2d'), m = Math.min(w, h), sand = h * .84;
  x.imageSmoothingQuality = 'high';
  let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;       // the same reef every time
  const fade = (y0, y1, ...colors) => { const g = x.createLinearGradient(0, y0, 0, y1); colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c)); return g; };
  const place = (part, a, b, unit) => { const s = part.size * unit; x.drawImage(getImage(path(part)), a - s / 2, b - s * part.base, s, s); };

  x.fillStyle = fade(0, sand, '#74c6f8', '#a3dcfb', '#cdeefd', '#ecf9fc', '#fff3cf'); x.fillRect(0, 0, w, h);   // always paler than the liquid
  place(SUN, w * .25, h * .17, m * .1);
  const clouds = [[.7, .15, .115], [.43, .32, .075], [.94, .33, .09], [.04, .36, .08]];
  if (w > h) clouds.push([.52, .12, .08], [.1, .1, .07]);
  for (const [a, b, size] of clouds) place(CLOUD, w * a, h * b, m * size);

  const shore = (dy, fill) => {
    x.fillStyle = fill; x.beginPath(); x.moveTo(0, h); x.lineTo(0, sand + dy);
    for (let a = 0; a <= w + 8; a += 8) x.lineTo(a, sand + dy + Math.sin(a / m * 5) * m * .018 + Math.sin(a / m * 11 + 1) * m * .008);
    x.lineTo(w, h); x.closePath(); x.fill();
  };
  shore(-m * .018, '#fff8e0'); shore(0, fade(sand, h, '#ffe9ad', '#ffd27a'));
  for (let i = 0; i < 70; i++) {                // grains and pebbles
    x.fillStyle = i % 3 ? '#eeb95f' : '#fff6d8'; x.beginPath();
    x.ellipse(random() * w, sand + (h - sand) * (.2 + .8 * random()), m * .005, m * .0035, 0, 0, 7); x.fill();
  }

  // reef garden, in two rows
  const n = Math.max(5, Math.round(w / (m * .13))), unit = m * .12;
  for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
    if (row && random() < .35) continue;
    const plant = PLANTS[(i * 3 + row * 4 + (i >> 3)) % 8];
    place(plant, (i + .5 + (random() - .5) * .5 + row * .4) / n * w, row ? h * .985 : sand + (h - sand) * .38, unit * plant.scale * (row ? .78 : 1) * (.85 + random() * .3));
    if (plant.file.startsWith('coral')) for (let k = 0; k < 14; k++) random();     // keeps the arrangement the reef was designed with
  }
  place(STARS[0], w * .3, h * .955, m * .11); place(STARS[1], w * .83, h * .94, m * .085);
  return canvas;
}
