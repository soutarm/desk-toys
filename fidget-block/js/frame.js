// Where the block is seen from. Drawing and touch both use this, so a finger always lands where it looks as if it does. The block is 2 across.
import {clamp} from './config.js';

const LENS = .2, TURN = .3, LEAN = .3, THUMB = 88;       // THUMB: on a tall screen the block stands this many pixels from the bottom, just clear of the buttons
export function lookAt(width, height) {
  const eye = [Math.sin(TURN) * Math.cos(LEAN), Math.sin(LEAN), Math.cos(TURN) * Math.cos(LEAN)], right = [Math.cos(TURN), 0, -Math.sin(TURN)], up = [-Math.sin(TURN) * Math.sin(LEAN), Math.cos(LEAN), -Math.cos(TURN) * Math.sin(LEAN)];
  const aspect = width / height, far = Math.max(1.42 / (LENS * aspect * .84), 1.5 / (LENS * .8)), middle = [0, 1.02, 0];
  const at = middle.map((v, i) => v + eye[i] * far), dot = a => -(a[0] * at[0] + a[1] * at[1] + a[2] * at[2]), near = 1, end = 60, fx = 1 / (LENS * aspect), fy = 1 / LENS, a = -(end + near) / (end - near), b = -2 * end * near / (end - near);
  const low = Math.min(...[[-1, 0, 1], [1, 0, 1]].map(p => { const q = p.map((v, i) => v - at[i]), along = axis => axis[0] * q[0] + axis[1] * q[1] + axis[2] * q[2]; return along(up) / -along(eye) / LENS; }));       // the nearest corners, -1 at the bottom of the screen
  const shift = aspect < 1 ? clamp(low + 1 - 2 * THUMB / height, 0, .55) : -.02;
  // columns: what gl_Position is made of
  const matrix = [0, 1, 2].flatMap(i => [right[i] * fx, up[i] * fy + eye[i] * shift, eye[i] * a, -eye[i]]).concat([dot(right) * fx, dot(up) * fy + dot(eye) * shift, dot(eye) * a + b, -dot(eye)]);
  return {width, height, eye, right, up, at, lens: LENS, shift, matrix};
}
// The line of sight through a point on the screen
export function ray(view, x, y) {
  const across = (x / view.width * 2 - 1) * view.lens * view.width / view.height, high = (1 - y / view.height * 2 + view.shift) * view.lens;
  return view.eye.map((v, i) => -v + view.right[i] * across + view.up[i] * high);
}
export const across = (view, px) => clamp(px / Math.min(view.width, view.height) * 2.6, -9, 9);        // how far a drag of so many pixels turns the block, in radians
