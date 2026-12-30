// Draws the cradle. All the work is in shaders/cradle.frag. This tells it where everything is.
import {clamp} from '../config.js';
import {settings} from '../state.js';
import {FINISHES} from '../finishes.js';
import {BASE, BAR, DEPTH, place} from '../frame.js';
import {lightIn, slantOf} from './window.js';
import {LEVELS, setUp} from './quality.js';
import {balls} from '../sim/cradle.js';
import {canvas, gl, loadShaders, buildProgram} from './webgl.js';

export {loadShaders as loadAssets};
const built = [];                              // the shader for each level, once it has been needed, or the promise of it

export function initRenderer() {
  built.length = 0;
  gl.bindVertexArray(gl.createVertexArray());
}
// Has to be waited for before drawing at that level
export const prepare = async level => { built[level] = await (built[level] ??= buildProgram('cradle', setUp(LEVELS[level]))); };

// Two bent bars, front and back: up, round the corner, across, and down again
function bars({side, top, corner}) {
  const from = [], to = [];
  for (const z of [DEPTH, -DEPTH]) {
    const bend = [0, 30, 60, 90].map(a => a * Math.PI / 180).map(a => [side - corner + corner * Math.cos(a), top - corner + corner * Math.sin(a), z]);
    const half = [[side, BASE, z], ...bend], points = [...half, ...half.map(([x, y]) => [-x, y, z]).reverse()];
    for (let i = 0; i < points.length - 1; i++) { from.push(...points[i]); to.push(...points[i + 1]); }
  }
  return {from, to};
}
const linear = v => Math.pow(v, 2.2);
function wallColour(hue) {                  // calm enough to sit behind the metal
  const f = n => { const k = (n + hue / 30) % 12; return .40 - .19 * clamp(Math.min(k - 3, 9 - k), -1, 1); }; return [f(0), f(8), f(4)].map(linear);
}

export function draw(view, level) {
  const n = balls.length, centres = balls.map((ball, i) => place(view, i, n, ball.angle));
  const hooks = centres.map(([x, y, z], i) => { const {angle} = balls[i]; return [x - Math.sin(angle) * 1.06, y + Math.cos(angle) * 1.06, z]; }), {from, to} = bars(view);
  const {program, at} = built[level], {looks, mirrors} = LEVELS[level];
  gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(program);
  gl.uniform2f(at.size, canvas.width, canvas.height);
  gl.uniform3fv(at.at, view.at); gl.uniform3fv(at.right, view.right); gl.uniform3fv(at.up, view.up); gl.uniform3fv(at.eye, view.eye);
  gl.uniform1f(at.lens, view.lens); gl.uniform1f(at.shift, view.shift); gl.uniform1f(at.top, view.top); gl.uniform1f(at.cord, view.cord); gl.uniform1f(at.bar, BAR); gl.uniform1f(at.deep, DEPTH);
  const light = lightIn(view); gl.uniform3fv(at.light, light); gl.uniform2fv(at.slant, slantOf(light));
  gl.uniform1i(at.barCount, from.length / 3); gl.uniform1i(at.looks, looks); gl.uniform1i(at.deepest, mirrors);
  gl.uniform1i(at.count, n); gl.uniform3fv(at['ball[0]'], centres.flat()); gl.uniform3fv(at['hook[0]'], hooks.flat()); gl.uniform3fv(at['from[0]'], from); gl.uniform3fv(at['to[0]'], to);
  gl.uniform3f(at.base, view.side + .8, BASE, DEPTH + .7);
  gl.uniform3fv(at.tint, FINISHES[settings.finish].tint); gl.uniform3fv(at.wall, wallColour(settings.hue));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
