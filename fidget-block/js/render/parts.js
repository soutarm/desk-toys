// What is on each side of the block, and where. Every part is a shape, a place on its side, and a look.
import {cog, knob, dome, ring, ball, box} from './meshes.js';
import * as click from '../sim/click.js';
import * as pop from '../sim/pop.js';
import * as spin from '../sim/spin.js';
import * as turn from '../sim/turn.js';
import * as gears from '../sim/gears.js';
import * as slide from '../sim/slide.js';

const SPINNER = .56;                         // from the middle of the spinner to the middle of each arm
export const SHAPES = {
  block: () => box(1, 1, 1, .2),
  rockerFrame: () => box(click.ROCKER.wide + .07, click.ROCKER.high + .07, .06, .055), rocker: () => box(click.ROCKER.wide, click.ROCKER.high, .13, .06), rockerDot: () => ring(.045, .085, .03), rockerLine: () => box(.02, .075, .02, .015),
  collar: () => ring(click.BUTTONS[0].r, click.BUTTONS[0].r + .07, .07), button: () => knob(click.BUTTONS[0].r - .015, .2, .07),
  seat: () => ring(pop.RADIUS - .005, pop.RADIUS + .035, .035), bubble: () => dome(pop.RADIUS, .19),
  axle: () => knob(.15, .3, .05), arm: () => box(.15, SPINNER / 2, .055, .05), lobe: () => ring(.13, .285, .16), weight: () => knob(.135, .115, .03), hub: () => ring(.13, .27, .19),
  dialBase: () => ring(turn.REACH - .04, turn.REACH + .1, .05), dial: () => knob(turn.REACH - .1, .3, .06, 240, turn.NOTCHES, .022), pit: () => knob(turn.ball.r + .03, .305, .002), socket: () => ring(turn.ball.r, turn.ball.r + .07, .035), roller: () => ball(turn.ball.r), spot: () => dome(.04, .008), mark: () => box(.035, .11, .02, .018), dot: () => dome(.022, .02),
  ...Object.fromEntries(gears.GEARS.flatMap(({teeth, r}, i) => [['cog' + i, () => cog(r - .004, .17, teeth, gears.DEEP)], ['dish' + i, () => ring(r * .36, r * .8, .185)]])), pin: () => knob(.07, .23, .03), hole: () => knob(.034, .19, .003),
  track: () => box(.84, .235, .035, .034), groove: () => box(.72, .05, .012, .011), stop: () => dome(.028, .016), knob: () => knob(slide.KNOB, .24, .06, 96, 12, .02), cap: () => knob(slide.KNOB * .62, .255, .02)
};

// Spots spread evenly over the ball in the dial, so that it can be seen to turn
const SPOTS = Array.from({length: 20}, (_, i) => { const z = 1 - (i + .5) / 10, a = i * 2.39996, d = Math.sqrt(1 - z * z); return [d * Math.cos(a), d * Math.sin(a), z]; });
const towards = ([x, y, z]) => { const k = Math.abs(z) < .9 ? [0, 0, 1] : [1, 0, 0], a = [k[1] * z - k[2] * y, k[2] * x - k[0] * z, k[0] * y - k[1] * x], d = Math.hypot(...a), u = a.map(v => v / d); return [...u, y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0], x, y, z]; };
const spun = a => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };       // columns
const tipped = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; };
const flat = (high, wide = 1) => [wide, 0, 0, 0, wide, 0, 0, 0, high];

// add(shape, x, y, height, look, own turn). looks: the colours chosen in Settings.
const DRAW = {
  Click(add, {second, third, dark, pale}) {
    const {x, y, high} = click.ROCKER, tilt = click.rocker.at * -.14; add('rockerFrame', x, y, 0, dark); add('rocker', x, y, .07, pale, tipped(tilt));
    const on = side => [x, y + side * high * .6 * Math.cos(tilt) - .13 * Math.sin(tilt), .2 * Math.cos(tilt) + side * high * .6 * Math.sin(tilt)];
    add('rockerLine', ...on(1), second, tipped(tilt)); add('rockerDot', ...on(-1), dark, tipped(tilt));
    click.BUTTONS.forEach((b, i) => { add('collar', b.x, b.y, 0, dark); add('button', b.x, b.y, -.1 * click.buttons[i].at, i ? third : second); });
  },
  Pop(add, {second, third, dark}) { pop.bubbles.forEach((b, i) => { add('seat', b.x, b.y, 0, dark); add('bubble', b.x, b.y, 0, i % 2 ? third : second, flat(.12 + .88 * Math.max(-.05, b.at), 1 - .04 * b.at)); }); },
  Spin(add, {second, third, dark}) {
    add('axle', 0, 0, 0, third);
    for (let i = 0; i < 3; i++) { const a = spin.spinner.angle + i * 2 * Math.PI / 3, x = -Math.sin(a), y = Math.cos(a); add('arm', x * SPINNER / 2, y * SPINNER / 2, .12, second, spun(a)); add('lobe', x * SPINNER, y * SPINNER, .06, second); add('weight', x * SPINNER, y * SPINNER, .07, third); }
    add('hub', 0, 0, .06, dark);
  },
  Turn(add, {second, third, pale, dark}) {
    add('dialBase', 0, 0, 0, dark); const a = turn.dial.at, r = turn.REACH - .22; add('dial', 0, 0, 0, second, spun(a)); add('pit', 0, 0, 0, dark); add('socket', 0, 0, .3, dark);
    const {r: size, turn: m, at} = turn.ball, middle = .25 - .06 * at; add('roller', 0, 0, middle, third);
    for (const p of SPOTS) { const n = [0, 3, 6].map(i => m[i] * p[0] + m[i + 1] * p[1] + m[i + 2] * p[2]); if (n[2] > 0) add('spot', n[0] * size, n[1] * size, middle + n[2] * size, pale, towards(n)); }
    add('mark', -Math.sin(a) * r, Math.cos(a) * r, .3, pale, spun(a));
    for (let i = 0; i < turn.NOTCHES; i++) { const b = i * turn.NOTCH; add('dot', Math.sin(b) * (turn.REACH + .03), Math.cos(b) * (turn.REACH + .03), .045, pale); }
  },
  Gears(add, {dark, second, third, pale}) {
    gears.GEARS.forEach((gear, i) => {
      const {x, y, r} = gear, a = gears.angleOf(gear), look = [second, third, pale][i], holes = [6, 4, 3][i]; add('cog' + i, x, y, .02, look, spun(a)); add('dish' + i, x, y, .02, look); add('pin', x, y, .02, i === 2 ? second : pale);
      for (let k = 0; k < holes; k++) { const b = a + k * 2 * Math.PI / holes; add('hole', x + Math.cos(b) * r * .58, y + Math.sin(b) * r * .58, .02, dark); }
    });
  },
  Slide(add, {dark, second, third, pale}) {
    slide.TRACKS.forEach((y, i) => {
      add('track', 0, y, 0, dark); add('groove', 0, y, .036, {tint: [.01, .01, .012], metal: 0, rough: .4});
      for (let k = 0; k < slide.STOPS[i]; k++) add('stop', k * slide.GAPS[i] - slide.END, y + .16, .035, pale);
      add('knob', slide.sliders[i].at, y, .03, i ? third : second); add('cap', slide.sliders[i].at, y, .03, pale);
    });
  }
};
export const drawSide = (name, add, looks) => DRAW[name](add, looks);
