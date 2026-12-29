// The size and shape of the cradle, and where it is seen from. One ball is 2 across.
// Drawing and touch both use this, so a finger always lands where it looks as if it does.
import {clamp, mix} from './config.js';
import {MOST} from './sim/cradle.js';

export const BASE = 1, DEPTH = 2.7, BAR = .17;                   // height of the base, how far apart the two frames are, and how thick the bars are
const GAP = 1, CORNER = 1.2, LENS = .19;                          // LENS: a long one, so nothing looks stretched

// turn: how far the view has been turned, in radians. Tall screens get longer strings.
export function lookAt(width, height, count, turn) {
  const tall = height / width, cord = clamp(5.2 + (tall - .6) * 5.4, 5.2, 13) * mix(.8, 1.1, (count - 3) / (MOST - 3)), swing = clamp(3.4 / cord, .22, .5), rest = BASE + GAP + 1, top = rest + cord, side = count + .9;
  const lean = .17, eye = [Math.sin(turn) * Math.cos(lean), Math.sin(lean), Math.cos(turn) * Math.cos(lean)];       // which way the camera is from the cradle
  const right = [Math.cos(turn), 0, -Math.sin(turn)], up = [-Math.sin(turn) * Math.sin(lean), Math.cos(lean), -Math.cos(turn) * Math.sin(lean)];
  const middle = [0, top * .47, 0], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // step back until the frame, and the balls at the ends of their swing, fit in the window
  const out = count - 1 + Math.sin(swing) * cord + 1, corners = [[side + .8, 0, DEPTH + .7], [side, top + BAR, DEPTH], [out, rest + .6, 0]].flatMap(([x, y, z]) => [[x, y, z], [-x, y, z], [x, y, -z], [-x, y, -z]]);
  const share = tall > 1 ? [.98, .8] : [.8, .84], aspect = width / height;
  let far = 10;
  for (const corner of corners) {
    const p = corner.map((v, i) => v - middle[i]), near = dot(p, eye);
    far = Math.max(far, near + Math.abs(dot(p, right)) / (LENS * aspect * share[0]), near + Math.abs(dot(p, up)) / (LENS * share[1]));
  }
  return {width, height, cord, swing, rest, top, side, corner: CORNER, right, up, eye, at: middle.map((v, i) => v + eye[i] * far), lens: LENS, shift: tall > 1 ? 0 : .01};
}

// Where a point on the screen looks: the direction from the camera
export function ray(view, x, y) {
  const across = (x / view.width * 2 - 1) * view.lens * view.width / view.height, high = (1 - y / view.height * 2 + view.shift) * view.lens;
  const d = view.eye.map((v, i) => -v + view.right[i] * across + view.up[i] * high), size = Math.hypot(...d);
  return d.map(v => v / size);
}
export const place = (view, i, count, angle) => [2 * i - count + 1 + Math.sin(angle) * view.cord, view.top - Math.cos(angle) * view.cord, 0];
// Where a ball is on the screen
export function onScreen(view, [x, y, z]) {
  const p = [x - view.at[0], y - view.at[1], z - view.at[2]], dot = a => a[0] * p[0] + a[1] * p[1] + a[2] * p[2], deep = -dot(view.eye);
  return {x: (dot(view.right) / deep / view.lens * view.height / view.width + 1) / 2 * view.width, y: (1 - dot(view.up) / deep / view.lens + view.shift) / 2 * view.height, r: 1 / deep / view.lens * view.height / 2};
}
// The angle a ball needs for it to be under a point on the screen
export function angleAt(view, i, count, x, y) {
  const d = ray(view, x, y), t = -view.at[2] / (Math.abs(d[2]) < 1e-3 ? -1e-3 : d[2]);          // where the line of sight crosses the balls
  const left = view.at[0] + d[0] * t - (2 * i - count + 1), down = view.top - (view.at[1] + d[1] * t);
  return Math.atan2(left, Math.max(down, view.cord * .25));
}
