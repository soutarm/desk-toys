// Where the machine is seen from. Drawing and touch both use this, so a finger always lands where it looks as if it does.
import {clamp} from './config.js';

const LENS = .2, TURN = .16, LEAN = .16, HIGH = 2.34, WIDE = 1.08;       // HIGH and WIDE: half of what has to fit in the window
// sway: how far the scene has been shaken to the right and up
export function lookAt(width, height, sway = {x: 0, y: 0}) {
  const eye = [Math.sin(TURN) * Math.cos(LEAN), Math.sin(LEAN), Math.cos(TURN) * Math.cos(LEAN)], right = [Math.cos(TURN), 0, -Math.sin(TURN)], up = [-Math.sin(TURN) * Math.sin(LEAN), Math.cos(LEAN), -Math.cos(TURN) * Math.sin(LEAN)];
  const aspect = width / height, MIDDLE = [0, 1.84, 0];
  const far = Math.max(WIDE / (LENS * aspect), HIGH / LENS) + .6, at = MIDDLE.map((v, i) => v + eye[i] * far - right[i] * sway.x - up[i] * sway.y), dot = a => -(a[0] * at[0] + a[1] * at[1] + a[2] * at[2]), near = 1, end = 80, fx = 1 / (LENS * aspect), fy = 1 / LENS, a = -(end + near) / (end - near), b = -2 * end * near / (end - near);
  const shift = clamp((far * LENS - HIGH) / (far * LENS) * .45, 0, .3);      // on a tall screen it stands a little lower, near the thumbs
  // columns: what gl_Position is made of
  const matrix = [0, 1, 2].flatMap(i => [right[i] * fx, up[i] * fy + eye[i] * shift, eye[i] * a, -eye[i]]).concat([dot(right) * fx, dot(up) * fy + dot(eye) * shift, dot(eye) * a + b, -dot(eye)]);
  return {width, height, eye, right, up, at, far, lens: LENS, shift, matrix};
}
// The line of sight through a point on the screen: where it starts and which way it goes
export function ray({eye, right, up, at, lens, shift, width, height}, x, y) { const across = (x / width * 2 - 1) * lens * width / height, high = (1 - y / height * 2 + shift) * lens, way = eye.map((v, i) => -v + right[i] * across + up[i] * high), long = Math.hypot(...way); return [at, way.map(v => v / long)]; }
// Where a place is on the screen, in pixels
export function onScreen({matrix: m, width, height}, [x, y, z]) { const at = i => m[i] * x + m[i + 4] * y + m[i + 8] * z + m[i + 12], w = at(3); return [(at(0) / w + 1) / 2 * width, (1 - at(1) / w) / 2 * height]; }
export const perPixel = view => 2 * view.lens * view.far / view.height;            // how big a pixel is, at the machine
