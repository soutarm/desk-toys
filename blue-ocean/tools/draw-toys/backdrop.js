// The parts of the backdrop: sun, cloud, coral, seaweed and starfish. The page arranges them to suit the window.
// These are flat cartoon shapes, not plastic. y points down here, and 0,0 is where the part is placed.
let x;
export const backdropOn = context => { x = context; };

let seed = 7;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const blob = (fill, f) => { x.fillStyle = fill; x.beginPath(); f(); x.fill(); };
const oval = (fill, a, b, rx, ry, t = 0) => blob(fill, () => x.ellipse(a, b, rx, ry, t, 0, 7));
const stroke = (color, width, f) => { x.strokeStyle = color; x.lineWidth = width; x.lineCap = x.lineJoin = 'round'; x.beginPath(); f(); x.stroke(); };

function sun() {
  x.save();
  for (let i = 0; i < 12; i++) {
    const l = i % 2 ? 1.62 : 1.9; x.rotate(Math.PI / 6);
    blob(i % 2 ? '#ffe45c' : '#ffd02e', () => { x.moveTo(-.2, -1.2); x.lineTo(0, -l); x.lineTo(.2, -1.2); x.closePath(); });
  }
  x.restore();
  oval('#ffb81f', 0, 0, 1.06, 1.06); oval('#ffdc3d', 0, 0, .95, .95); oval('#fff0a0', -.28, -.3, .34, .24, -.6);
}

function cloud() {
  const puffs = [[-1, .1, .5], [-.45, -.28, .62], [.25, -.4, .72], [.9, -.02, .52]];
  const body = dy => { for (const [a, b, r] of puffs) { x.moveTo(a + r, b + dy); x.arc(a, b + dy, r, 0, 7); } x.rect(-1, dy + .05, 1.9, .5); };
  blob('#bfe6fb', () => body(.12)); blob('#ffffff', () => body(0));
}

const weed = (color, dark) => () => {
  for (const [o, l, side] of [[-.16, .75, 1], [.02, 1.1, -1], [.2, .85, 1]]) {
    const wave = off => { x.moveTo(o + off, 0); for (let i = 1; i <= 14; i++) x.lineTo(o + off + Math.sin(i * .75 * side) * .07 * (i / 14 + .3), -i / 14 * l); };
    stroke(dark, .13, () => wave(0)); stroke(color, .085, () => wave(-.012));
  }
};

const coral = (color, light) => () => {
  const branches = [];
  const grow = (a, b, t, l, d) => {
    const c = a + Math.sin(t) * l, e = b - Math.cos(t) * l; branches.push([a, b, c, e, d]);
    if (d < 3) { grow(c, e, t - .5 - random() * .2, l * .74, d + 1); grow(c, e, t + .48 + random() * .2, l * .7, d + 1); }
  };
  grow(0, 0, 0, .36, 0);
  for (const [a, b, c, e, d] of branches) stroke(color, .17 - d * .025, () => { x.moveTo(a, b); x.lineTo(c, e); });
  for (const [a, b, c, e] of branches) stroke(light, .035, () => { x.moveTo(a - .03, b); x.lineTo(c - .03, e); });
};

const brain = (color, dark) => () => {
  blob(color, () => { x.arc(0, 0, .42, Math.PI, 0); x.closePath(); });
  for (let i = 0; i < 4; i++) stroke(dark, .035, () => x.arc(0, 0, .1 + i * .085, Math.PI * 1.08, Math.PI * 1.92));
};

const tubes = (color, dark) => () => {
  for (const [o, l] of [[-.2, .55], [.02, .85], [.23, .45]]) {
    blob(color, () => x.roundRect(o - .1, -l, .2, l + .04, [.06, .06, 0, 0])); oval(dark, o, -l + .02, .085, .045);
  }
};

const starfish = color => () => {
  const points = () => { for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5 - 1.3, q = i % 2 ? .1 : .22; x.lineTo(Math.cos(t) * q, Math.sin(t) * q); } x.closePath(); };
  blob(color, points); stroke(color, .07, points);
};

// size: how many units the picture covers. base: how far down it the placing point is, 0 to 1.
// js/render/backdrop.js needs the same two numbers.
const PLANT = {size: 1.8, base: .78, pixels: 384};
export const backdrop = {
  'sun': {draw: sun, size: 4, base: .5, pixels: 512},
  'cloud': {draw: cloud, size: 3.2, base: .5, pixels: 512},
  'seaweed-green': {...PLANT, draw: weed('#3bd267', '#148f45')},
  'seaweed-lime': {...PLANT, draw: weed('#9be33c', '#4e9e1d')},
  'seaweed-teal': {...PLANT, draw: weed('#25c98a', '#0c8059')},
  'coral-pink': {...PLANT, draw: coral('#ff4f7b', '#ffa3b9')},
  'coral-orange': {...PLANT, draw: coral('#ff8126', '#ffc18a')},
  'brain-coral-yellow': {...PLANT, draw: brain('#ffb02e', '#d97a0c')},
  'brain-coral-pink': {...PLANT, draw: brain('#ff7ac0', '#cf3b8c')},
  'tube-coral': {...PLANT, draw: tubes('#c06bff', '#6d28b8')},
  'starfish-orange': {...PLANT, draw: starfish('#ff6a3d'), size: .6, base: .5, pixels: 256},
  'starfish-yellow': {...PLANT, draw: starfish('#ffcf33'), size: .6, base: .5, pixels: 256}
};
