// Draws the block, its parts, the desk and the wall: first from the light, for the shadows, then from the camera
import {clamp} from '../config.js';
import {settings} from '../state.js';
import {materials} from '../looks.js';
import {SIDES, apply, facing, lift} from '../sim/block.js';
import {canvas, gl, loadShaders, buildPrograms} from './webgl.js';
import {lightIn, slantOf} from './window.js';
import {load, sheet} from './meshes.js';
import {SHAPES, drawSide} from './parts.js';

export {loadShaders as loadAssets};
const SHADOW = 1024, REACH = 3.1;
let programs, shapes, map, frame;

// The light's own flat view of the block
function sunView(light) {
  const d = Math.hypot(light[0], light[2]), u = [light[2] / d, 0, -light[0] / d], v = [light[1] * u[2], light[2] * u[0] - light[0] * u[2], -light[1] * u[0]], middle = [.25, .7, -.3], dot = a => -(a[0] * middle[0] + a[1] * middle[1] + a[2] * middle[2]) / REACH;
  return [0, 1, 2].flatMap(i => [u[i] / REACH, v[i] / REACH, -light[i] / 6, 0]).concat([dot(u), dot(v), -dot(light) * REACH / 6, 1]);
}

export function initRenderer() {
  programs = buildPrograms(); shapes = Object.fromEntries(Object.entries(SHAPES).map(([name, make]) => [name, load(make())])); shapes.sheet = load(sheet(30, 30));
  map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.enable(gl.DEPTH_TEST);
}
const linear = v => Math.pow(v, 2.2);
function wallColour(hue) { const f = n => { const k = (n + hue / 30) % 12; return .40 - .19 * clamp(Math.min(k - 3, 9 - k), -1, 1); }; return [f(0), f(8), f(4)].map(linear); }

// Everything on the block, as [shape, matrix, look]
function gather(looks) {
  const m = facing(), centre = [0, 1 + lift(), 0], list = [['block', [m[0], m[3], m[6], 0, m[1], m[4], m[7], 0, m[2], m[5], m[8], 0, ...centre, 1], looks.block]];
  for (const side of SIDES) {
    const r = apply(m, side.right), u = apply(m, side.up), o = apply(m, side.out);
    drawSide(side.name, (shape, x, y, high, look, own = [1, 0, 0, 0, 1, 0, 0, 0, 1]) => {
      const column = k => [0, 1, 2].map(i => r[i] * own[k] + u[i] * own[k + 1] + o[i] * own[k + 2]);
      list.push([shape, [...column(0), 0, ...column(3), 0, ...column(6), 0, ...[0, 1, 2].map(i => centre[i] + r[i] * x + u[i] * y + o[i] * (1 + high)), 1], look]);
    }, looks);
  }
  return list;
}
const put = shape => { gl.bindVertexArray(shapes[shape].vao); gl.drawElements(gl.TRIANGLES, shapes[shape].count, gl.UNSIGNED_SHORT, 0); };

export function draw(view) {
  const light = lightIn(view), SUN = sunView(light), list = gather(materials(settings.look)); let {program, at} = programs.shadow;
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(program); gl.uniformMatrix4fv(at.sun, false, SUN);
  for (const [shape, model] of list) { gl.uniformMatrix4fv(at.model, false, model); put(shape); }

  ({program, at} = programs.shape);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, map); gl.uniform1i(at.shadow, 0); gl.uniformMatrix4fv(at.sun, false, SUN); gl.uniformMatrix4fv(at.view, false, view.matrix); gl.uniform3fv(at.eye, view.at); gl.uniform3fv(at.wall, wallColour(settings.hue)); gl.uniform1f(at.height, lift()); gl.uniform3fv(at.light, light); gl.uniform2fv(at.slant, slantOf(light));
  gl.uniform1i(at.what, 0);
  for (const [shape, model, {tint, metal, rough}] of list) { gl.uniformMatrix4fv(at.model, false, model); gl.uniform3fv(at.tint, tint); gl.uniform1f(at.metal, metal); gl.uniform1f(at.rough, rough); put(shape); }
  gl.uniform1i(at.what, 1); gl.uniformMatrix4fv(at.model, false, [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 24.5, 1]); put('sheet');
  gl.uniform1i(at.what, 2); gl.uniformMatrix4fv(at.model, false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 30, -5.5, 1]); put('sheet');
}
