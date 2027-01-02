// Draws the ice cream that has come loose. All of it is first added up in small pictures of its own, where beads that are close melt together, and then a smooth surface is made of that.
import {canvas, gl} from './webgl.js';
import {cream, MOST} from '../sim/cream.js';
import {ball} from './meshes.js';

const EACH = 7, SIZE = .1, HIGH = 720, list = new Float32Array(MOST * EACH);          // HIGH: the most rows in the small pictures
let balls, squares, buffer, corners = 0, count = 0, able = false, maps = [], frames = [], wide = 0, high = 0;       // able: whether this browser can melt them together
function shape(points, triangles) {                         // the same beads, each as a ball or as a square
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer); for (const [place, size, from] of [[3, 4, 0], [4, 3, 4]]) { gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, size, gl.FLOAT, false, EACH * 4, from * 4); gl.vertexAttribDivisor(place, 1); } return vao;
}
export function initLumps() {
  buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.DYNAMIC_DRAW);
  const {corners: points, triangles} = ball(1, 8, 12); balls = shape(Array.from({length: points.length / 2}, (_, i) => points[Math.floor(i / 3) * 6 + i % 3]), triangles); corners = triangles.length; squares = shape([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3]);
  maps = []; frames = []; wide = high = 0; able = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));          // if not, it stays balls
}
const NAMES = ['nearest', 'front', 'much', 'skin', 'form'], FORMATS = ['R16F', 'RGBA16F', 'R16F', 'RGBA16F', 'RGBA16F'];       // the small pictures, in the order they are made
const into = (...list) => { const frame = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); list.forEach((map, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, map, 0)); gl.drawBuffers(list.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) able = false; return frame; };
function fit() {                                            // makes the small pictures the shape of the window
  const k = Math.min(1, HIGH / canvas.height), w = Math.max(1, Math.round(canvas.width * k)), h = Math.max(1, Math.round(canvas.height * k)); if (w === wide && h === high) return; wide = w; high = h;
  maps.forEach(map => gl.deleteTexture(map)); frames.forEach(frame => gl.deleteFramebuffer(frame));
  maps = FORMATS.map(format => { const map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map); gl.texStorage2D(gl.TEXTURE_2D, 1, gl[format], wide, high); for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value); return map; });
  frames = [into(maps[0]), into(maps[1], maps[2]), into(maps[3], maps[4])];
}
// Call before drawing, once for each picture. shift: how far the belt has moved. far: how far to the side can be seen
export function sendLumps(shift, far) {
  const {n, at, loose, colours} = cream; count = 0;
  for (let i = 0; i < n; i++) { const a = i * 3; if (!loose[i] || Math.abs(at[a] + shift) > far) continue; const k = count++ * EACH; list[k] = at[a]; list[k + 1] = at[a + 1]; list[k + 2] = at[a + 2]; list[k + 3] = SIZE + .02 * ((i * .618) % 1); list[k + 4] = colours[a]; list[k + 5] = colours[a + 1]; list[k + 6] = colours[a + 2]; }
  if (count) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, count * EACH); }
}
export function putBalls() { if (!count) return; gl.bindVertexArray(balls); gl.drawElementsInstanced(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0, count); }
const read = (at, ...names) => { for (const name of names) { const i = NAMES.indexOf(name); gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, maps[i]); gl.uniform1i(at[name], 1 + i); } gl.activeTexture(gl.TEXTURE0); };
const square = () => gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0), all = () => gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, count);
function where(at, view, shift) {
  gl.uniform3fv(at.eye, view.at); gl.uniform3fv(at.right, view.right); gl.uniform3fv(at.up, view.up); gl.uniform3fv(at.toward, view.eye); gl.uniform1f(at.far, view.far); gl.uniformMatrix4fv(at.view, false, view.matrix);
  gl.uniform1f(at.along, shift); gl.uniform1f(at.lift, view.shift); gl.uniform2f(at.wide, view.lens * view.width / view.height, view.lens);
}
// scene: sets what every drawing in the light needs. Returns false if it cannot be done here
export function putWax({near, drop, melt, wax}, view, shift, scene, shine) {
  if (!count) return true; if (able) { gl.activeTexture(gl.TEXTURE1); fit(); gl.activeTexture(gl.TEXTURE0); } if (!able) return false;
  const start = ({program, at}, k) => { gl.useProgram(program); where(at, view, shift); gl.bindFramebuffer(gl.FRAMEBUFFER, frames[k]); gl.viewport(0, 0, wide, high); };
  gl.bindVertexArray(squares); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
  start(near, 0); gl.clearBufferfv(gl.COLOR, 0, [-99, 0, 0, 0]); gl.blendEquation(gl.MAX); all(); gl.blendEquation(gl.FUNC_ADD);
  start(drop, 1); read(drop.at, 'nearest'); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]); gl.blendFunc(gl.ONE, gl.ONE); all(); gl.disable(gl.BLEND);
  start(melt, 2); read(melt.at, 'nearest', 'front', 'much'); square();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  scene(wax); where(wax.at, view, shift); gl.uniform1f(wax.at.shine, shine); read(wax.at, 'skin', 'form'); square(); gl.disable(gl.BLEND); return true;
}
