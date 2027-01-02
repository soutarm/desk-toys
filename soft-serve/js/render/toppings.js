// Draws the bowl of cherries, the jar, and every cherry and sprinkle
import {SPRINKLES} from '../looks.js';
import {belt} from '../sim/belt.js';
import {ROUND, cherries} from '../sim/cherries.js';
import {BOWL, JAR} from '../sim/place.js';
import {ALL, sprinkles} from '../sim/sprinkles.js';
import {jar, tiltOfJar} from '../sim/toppings.js';
import {gl} from './webgl.js';
import {knob, lathe} from './meshes.js';

const STANDING = [1, 0, 0, 0, 0, -1, 0, 1, 0], {wide, high} = JAR, LID = .11, arc = (x, y, r, from, to, n = 6) => Array.from({length: n + 1}, (_, i) => { const a = (from + (to - from) * i / n) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
// A round one with a dent at the top, where the stem is
const fruit = () => lathe(Array.from({length: 25}, (_, i) => { const a = Math.PI * (i / 24 - 1), from = Math.PI + a, r = ROUND * (1 - .26 * Math.exp(-((Math.PI - from) ** 2) / .12)); return [Math.sin(from) * r, -Math.cos(from) * r]; }), 36);
function bent() { const shape = lathe([[0, 0], [.011, .002], ...Array.from({length: 9}, (_, i) => [.0105, .01 + i * .026]), [.017, .235], [.017, .245], [0, .25]], 10), c = shape.corners; for (let i = 0; i < c.length; i += 6) c[i] += c[i + 2] ** 2 * 1.7; return shape; }
export const TOPPINGS = {
  fruit, bent, bowl: () => lathe([[.1, 0], [.13, .012], [.125, .03], [.19, .07], [.245, .14], [BOWL.wide, .2], [.262, .212], [.25, .2], [.22, .13], [0, .1]], 48),
  jar: () => lathe([[0, 0], [wide - .03, 0], ...arc(wide - .03, .03, .03, -90, 0), ...arc(wide - .04, high - LID - .04, .04, 0, 80), [wide - .035, high - LID + .01]], 40), lid: () => lathe([[wide - .012, 0], [wide - .005, .012], ...arc(wide - .05, LID - .045, .045, 0, 90), [0, LID]], 40, 0), hole: () => knob(.013, .004, .002)
};
const HEAP = [[-.1, .262, .05, .4], [.09, .262, .07, -.5], [-.01, .262, -.11, 1.7], [0, .41, .0, .2]];       // the cherries in the bowl: where, and how far each is turned
const HOLES = [[0, 0], ...Array.from({length: 6}, (_, i) => [Math.cos(i * 1.047) * .05, Math.sin(i * 1.047) * .05])];
// The stem comes out of the top of the cherry
function cherry(add, look, at, turn) { add('fruit', at, look.cherry, turn); const up = turn.slice(6); add('bent', at.map((v, k) => v + up[k] * ROUND * .7), look.stem, turn); }
export function drawToppings(add, look, far) {
  add('bowl', [BOWL.x, 0, BOWL.z], look.body, STANDING);
  for (const [x, y, z, a] of HEAP) { const c = Math.cos(a), s = Math.sin(a), lean = .5, p = Math.sin(lean), q = Math.cos(lean); cherry(add, look, [BOWL.x + x, y, BOWL.z + z], [c, 0, s, s * q, p, -c * q, -s * p, q, c * p]); }
  for (const {at, turn} of cherries) if (Math.abs(at[0] + belt.at) < far) cherry(add, look, [at[0] + belt.at, at[1], at[2]], turn);
  const {turn, place} = jarPlace(); add('jar', place([0, 0, 0]), look.glass, turn); add('lid', place([0, 0, high - LID]), look.knobs[1], turn); for (const [x, y] of HOLES) add('hole', place([x, y, high - .002]), look.dark, turn);
}
// It turns about its middle
function jarPlace() {
  const a = tiltOfJar(), c = Math.cos(a), s = Math.sin(a), turn = [c, s, 0, 0, 0, -1, -s, c, 0], middle = [jar.at[0], jar.at[1] + high / 2, jar.at[2]];
  return {turn, place: ([x, y, z]) => { z -= high / 2; return middle.map((v, k) => v + turn[k] * x + turn[k + 3] * y + turn[k + 6] * z); }, way: ([x, y, z]) => [0, 1, 2].map(k => turn[k] * x + turn[k + 3] * y + turn[k + 6] * z)};
}
// The ones that are seen through the side of the jar
const INSIDE = Array.from({length: 64}, (_, i) => { const a = i * 2.39996, up = .035 + .24 * ((i * .7549) % 1), b = i * 1.7, r = wide - .004; return {at: [Math.cos(a) * r, Math.sin(a) * r, up], along: [-Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b)], colour: i % SPRINKLES.length}; });

const EACH = 9, MOST = ALL + INSIDE.length, list = new Float32Array(MOST * EACH); let vao, buffer, corners = 0, count = 0;
export function initSprinkles() {
  const {corners: points, triangles} = lathe([...arc(0, -.03, .0175, -90, 0, 3), ...arc(0, .03, .0175, 0, 90, 3)], 8); corners = triangles.length; vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW); for (const [place, from] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, 3, gl.FLOAT, false, 24, from); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, list.byteLength, gl.DYNAMIC_DRAW); for (const place of [3, 4, 5]) { gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, 3, gl.FLOAT, false, EACH * 4, (place - 3) * 12); gl.vertexAttribDivisor(place, 1); }
}
export function sendSprinkles(shift, far) {
  count = 0; const put = (at, colour, along, x = 0) => { const k = count++ * EACH; for (let c = 0; c < 3; c++) { list[k + c] = at[c]; list[k + 3 + c] = SPRINKLES[colour][c]; list[k + 6 + c] = along[c]; } list[k] += x; };
  for (const {at, along, colour} of sprinkles) if (Math.abs(at[0] + shift) < far) put(at, colour, along, shift); const {place, way} = jarPlace(); for (const {at, along, colour} of INSIDE) put(place(at), colour, way(along));
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, list, 0, count * EACH);
}
export function putSprinkles() { gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, corners, gl.UNSIGNED_SHORT, 0, count); }
