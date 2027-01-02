// Draws the machine, the cones, the desk and the wall: first from the light, for the shadows, then from the camera
import {clamp} from '../config.js';
import {settings} from '../state.js';
import {materials} from '../looks.js';
import {belt} from '../sim/belt.js';
import {perPixel} from '../frame.js';
import {canvas, gl, loadShaders, buildPrograms} from './webgl.js';
import {lightIn} from './window.js';
import {load, sheet} from './meshes.js';
import {FLAT, SHAPES, drawCones, drawParts, drawToppings} from './parts.js';
import {inSight, initCream, sendCream} from './cream.js';
import {initSprinkles, putSprinkles, sendSprinkles} from './toppings.js';
import {initLumps, putBalls, putWax, sendLumps} from './lumps.js';

export {loadShaders as loadAssets};
const SHADOW = 1536, REACH = 3.3, FAR = 9;
let programs, shapes, map, frame;

// The light's own flat view of the machine
function sunView(light) {
  const d = Math.hypot(light[0], light[2]), u = [light[2] / d, 0, -light[0] / d], v = [light[1] * u[2], light[2] * u[0] - light[0] * u[2], -light[1] * u[0]], middle = [.2, 1.7, -.3], dot = a => -(a[0] * middle[0] + a[1] * middle[1] + a[2] * middle[2]) / REACH;
  return [0, 1, 2].flatMap(i => [u[i] / REACH, v[i] / REACH, -light[i] / FAR, 0]).concat([dot(u), dot(v), -dot(light) * REACH / FAR, 1]);
}

export function initRenderer() {
  programs = buildPrograms(); shapes = Object.fromEntries(Object.entries(SHAPES).map(([name, make]) => [name, load(make())])); shapes.sheet = load(sheet(30, 30)); initCream(); initLumps(); initSprinkles();
  map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
  frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0);
  gl.enable(gl.DEPTH_TEST);
}
const linear = v => Math.pow(v, 2.2);
function wallColour(hue) { const f = n => { const k = (n + hue / 30) % 12; return .66 - .24 * clamp(Math.min(k - 3, 9 - k), -1, 1); }; return [f(0), f(8), f(4)].map(linear); }

// Everything there is, as [shape, matrix, look]
function gather(look, far) {
  const list = [], add = (shape, [x, y, z], look, own = FLAT) => list.push([shapes[shape], [own[0], own[1], own[2], 0, own[3], own[4], own[5], 0, own[6], own[7], own[8], 0, x, y, z, 1], look]);
  drawParts(add, look); drawCones(add, look, far); drawToppings(add, look, far); for (const part of inSight(belt.at, far)) list.push([part, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, belt.at, 0, 0, 1], look.cream]); return list;
}
const put = shape => { gl.bindVertexArray(shape.vao); gl.drawElements(gl.TRIANGLES, shape.count, shape.type || gl.UNSIGNED_SHORT, shape.first || 0); };

export function draw(view) {
  sendCream(); const light = lightIn(view), SUN = sunView(light), look = materials(settings.look, settings.scoop); let {program, at} = programs.shadow;
  const far = view.width / 2 * perPixel(view) * 1.1 + .6, list = gather(look, far); sendLumps(belt.at, far); sendSprinkles(belt.at, far); gl.vertexAttrib3f(2, 1, 0, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, SHADOW, SHADOW); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(program); gl.uniformMatrix4fv(at.sun, false, SUN);
  for (const [shape, model] of list) { gl.uniformMatrix4fv(at.model, false, model); put(shape); }
  ({program, at} = programs.blobShadow); gl.useProgram(program); gl.uniformMatrix4fv(at.sun, false, SUN); gl.uniform1f(at.along, belt.at); putBalls();

  const scene = ({program, at}) => { gl.useProgram(program); gl.uniform1i(at.shadow, 0); gl.uniformMatrix4fv(at.sun, false, SUN); gl.uniformMatrix4fv(at.view, false, view.matrix); gl.uniform3fv(at.eye, view.at); gl.uniform3fv(at.wall, wallColour(settings.hue)); gl.uniform3fv(at.light, light); };
  ({program, at} = programs.shape);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, map); scene(programs.shape);
  for (const [shape, model, {tint, shine, kind = 0}] of list) { gl.uniform1i(at.what, kind); gl.uniformMatrix4fv(at.model, false, model); gl.uniform3fv(at.tint, tint); gl.uniform1f(at.shine, shine); put(shape); }
  gl.uniform1i(at.what, 1); gl.uniformMatrix4fv(at.model, false, [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 24.5, 1]); put(shapes.sheet);
  gl.uniform1i(at.what, 2); gl.uniformMatrix4fv(at.model, false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 30, -5.5, 1]); put(shapes.sheet);
  scene(programs.sprinkle); gl.uniform1i(programs.sprinkle.at.what, 5); gl.uniform1f(programs.sprinkle.at.shine, .6); putSprinkles();
  if (putWax(programs, view, belt.at, scene, look.cream.shine)) return;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); ({at} = programs.blob); scene(programs.blob); gl.uniform1i(at.what, 4); gl.uniform1f(at.shine, look.cream.shine); gl.uniform1f(at.along, belt.at); putBalls();
}
