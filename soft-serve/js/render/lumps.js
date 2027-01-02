// Draws the ice cream that has been broken up: a soft ball for each loose bead
import {gl} from './webgl.js';
import {cream, MOST, outward} from '../sim/cream.js';
import {ball} from './meshes.js';

const EACH = 16, list = new Float32Array(MOST * EACH); let vao, buffer, corners = 0, count = 0, picture = 0;
export function initLumps() {
  const {corners: points, triangles} = ball(1, 9, 14), only = new Float32Array(points.length / 2); for (let i = 0; i < points.length / 6; i++) for (let k = 0; k < 3; k++) only[i * 3 + k] = points[i * 6 + k];
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, only, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW); corners = triangles.length;
  buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.DYNAMIC_DRAW); let from = 0; for (const [place, size] of [[3, 4], [4, 3], [5, 3], [6, 3], [7, 3]]) { gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, size, gl.FLOAT, false, EACH * 4, from * 4); gl.vertexAttribDivisor(place, 1); from += size; }
}
// Call before drawing, once for each picture. shift: how far the belt has moved. far: how far to the side can be seen
export function sendLumps(shift, far) {
  const {n, at, loose, colours, still, out, other, side} = cream; count = 0; picture++;
  for (let i = 0; i < n; i++) {
    const a = i * 3; if (!loose[i] || Math.abs(at[a] + shift) > far) continue; if (!still[i] || (i + picture) % 6 === 0) outward(i); const k = count++ * EACH;
    list[k] = at[a]; list[k + 1] = at[a + 1]; list[k + 2] = at[a + 2]; list[k + 3] = .15 + .036 * ((i * .618) % 1); list[k + 4] = colours[a]; list[k + 5] = colours[a + 1]; list[k + 6] = colours[a + 2]; list[k + 7] = out[a]; list[k + 8] = out[a + 1]; list[k + 9] = out[a + 2]; for (let m = 0; m < 3; m++) { list[k + 10 + m] = other[a + m]; list[k + 13 + m] = side[a + m]; }
  }
  if (count) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, count * EACH); }
}
export function putLumps() { if (!count) return; gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0, count); }
