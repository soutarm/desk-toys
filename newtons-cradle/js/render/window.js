// Where the light comes from
import {clamp} from '../config.js';
import {lightFrom} from '../input/light.js';

const WINDOW = [-.533, .666, .522];
// Which way the window is: where it was set, moved by the phone, but always high enough and near enough in front to light what faces you
export function lightIn({right, up, eye}) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], [x, y, z] = lightFrom([right, up, eye].map(axis => dot(axis, WINDOW)));
  const [a, b, c] = [0, 1, 2].map(i => right[i] * x + up[i] * y + eye[i] * z), light = [clamp(a, -.8, .8), Math.max(b, .42), Math.max(c, .28)], long = Math.hypot(...light);
  return light.map(v => v / long);
}
export const slantOf = light => [0, 1].map(i => clamp(light[i] / light[2] - WINDOW[i] / WINDOW[2], -1.5, 1.5));
