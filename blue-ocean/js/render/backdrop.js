// The backdrop: a pale cartoon sky fading down to a sandy floor with a reef garden. No sea in it: the liquid is the sea.
import {drawPartsOn, sun, cloud, weed, coral, brain, tubes, starfish} from './reef.js';

const LARGEST = 4096;             // pixels along the longer side
const PLANTS = [
  {draw: weed('#3bd267', '#148f45'), size: 1.15}, {draw: coral('#ff4f7b', '#ffa3b9'), size: .85},
  {draw: brain('#ffb02e', '#d97a0c'), size: .85}, {draw: weed('#9be33c', '#4e9e1d'), size: .9},
  {draw: tubes('#c06bff', '#6d28b8'), size: .75}, {draw: coral('#ff8126', '#ffc18a'), size: .95},
  {draw: weed('#25c98a', '#0c8059'), size: 1.3}, {draw: brain('#ff7ac0', '#cf3b8c'), size: .65}
];

// Returns a canvas in the shape of the window
export function paintBackdrop(w, h) {
  const shrink = Math.min(1, LARGEST / Math.max(w, h)); w = Math.round(w * shrink); h = Math.round(h * shrink);
  const canvas = Object.assign(document.createElement('canvas'), {width: w, height: h});
  const x = canvas.getContext('2d'), m = Math.min(w, h), sand = h * .84;
  let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;       // the same reef every time
  const fade = (y0, y1, ...colors) => { const g = x.createLinearGradient(0, y0, 0, y1); colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c)); return g; };
  const place = (draw, a, b, size) => { x.save(); x.translate(a, b); x.scale(size, size); draw(); x.restore(); };
  drawPartsOn(x, random);

  x.fillStyle = fade(0, sand, '#74c6f8', '#a3dcfb', '#cdeefd', '#ecf9fc', '#fff3cf'); x.fillRect(0, 0, w, h);   // always paler than the liquid
  place(sun, w * .25, h * .17, m * .1);
  const clouds = [[.7, .15, .115], [.43, .32, .075], [.94, .33, .09], [.04, .36, .08]];
  if (w > h) clouds.push([.52, .12, .08], [.1, .1, .07]);
  for (const [a, b, size] of clouds) place(cloud, w * a, h * b, m * size);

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
    place(plant.draw, (i + .5 + (random() - .5) * .5 + row * .4) / n * w, row ? h * .985 : sand + (h - sand) * .38, unit * plant.size * (row ? .78 : 1) * (.85 + random() * .3));
  }
  place(starfish('#ff6a3d'), w * .3, h * .955, m * .11); place(starfish('#ffcf33'), w * .83, h * .94, m * .085);
  return canvas;
}
