// The shapes everything is built from. Each is a list of corners (place and normal, six numbers) and a list of triangles.
import {gl} from './webgl.js';

// Turns an outline round an axis, as on a lathe. outline: [distance from the axis, height] from the bottom outwards to the top. grips: ridges round the edge. square: 0 for
// round ridges, more for teeth with flat tops.
export function lathe(outline, around = 48, grips = 0, deep = 0, square = 0) {
  const corners = [], triangles = [], n = outline.length;
  const slopes = outline.map((_, i) => { const a = outline[Math.max(0, i - 1)], b = outline[Math.min(n - 1, i + 1)], x = b[1] - a[1], y = a[0] - b[0], d = Math.hypot(x, y) || 1; return [x / d, y / d]; });
  for (let k = 0; k <= around; k++) {
    const a = k / around * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), bend = Math.tanh(square * Math.cos(a * grips)), most = Math.tanh(square),
      wave = 1 + deep * (square ? bend / most : Math.cos(a * grips)), lean = deep * grips * Math.sin(a * grips) * (square ? square * (1 - bend * bend) / most : 1) / wave;
    outline.forEach(([r, z], i) => { const [out, up] = slopes[i], x = out * (c - lean * s), y = out * (s + lean * c), d = Math.hypot(x, y, up) || 1; corners.push(r * wave * c, r * wave * s, z, x / d, y / d, up / d); });
  }
  for (let k = 0; k < around; k++) for (let i = 0; i < n - 1; i++) { const a = k * n + i, b = a + n; triangles.push(a, b, a + 1, a + 1, b, b + 1); }
  return {corners, triangles};
}
const arc = (x, y, r, from, to, steps = 6) => Array.from({length: steps + 1}, (_, i) => { const a = (from + (to - from) * i / steps) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
export const knob = (r, high, soft, ...rest) => lathe([[r, -.05], [r, high - soft - .001], ...arc(r - soft, high - soft, soft, 0, 90), [r - soft - .001, high], [0, high]], ...rest);
export const cog = (r, high, teeth, deep) => lathe([[r, .03], [r, high - .025], ...arc(r - .02, high - .02, .02, 15, 90, 3), [0, high]], teeth * 20, teeth, deep / r, 1.7);
export const dome = (r, high) => lathe([...arc(0, 0, 1, 0, 90, 12)].map(([x, y]) => [x * r, y * high]), 40);
export const ring = (inside, outside, high) => { const soft = Math.min((outside - inside) / 2, high) * .9; return lathe([[outside, -.1], [outside, high - soft - .001], ...arc(outside - soft, high - soft, soft, 0, 90), ...arc(inside + soft, high - soft, soft, 90, 180), [inside, -.1]], 72); };
export const ball = (r, up = 20, around = 32) => lathe(arc(0, 0, r, -90, 90, up), around);

// A box with rounded edges. wide, high and deep are half sizes.
export function box(wide, high, deep, soft) {
  const corners = [], triangles = [], half = [wide, high, deep], inner = half.map(v => v - soft), STEPS = 6;
  const line = v => { const turn = Array.from({length: STEPS + 1}, (_, i) => v - soft + soft * Math.tan(i / STEPS * Math.PI / 4)); return [...turn.map(t => -t).reverse(), ...turn]; };
  for (let axis = 0; axis < 3; axis++) for (const way of [1, -1]) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3, us = line(half[u]), vs = line(half[v]), first = corners.length / 6;
    for (const b of vs) for (const a of us) {
      const p = []; p[axis] = way * half[axis]; p[u] = a; p[v] = b;
      const core = p.map((c, i) => Math.max(-inner[i], Math.min(inner[i], c))), n = p.map((c, i) => c - core[i]), d = Math.hypot(...n) || 1;
      corners.push(...core.map((c, i) => c + n[i] / d * soft), ...n.map(c => c / d));
    }
    const w = us.length; for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = first + j * w + i; way > 0 ? triangles.push(a, a + 1, a + w, a + w, a + 1, a + w + 1) : triangles.push(a, a + w, a + 1, a + w, a + w + 1, a + 1); }
  }
  return {corners, triangles};
}
export const sheet = (wide, high) => ({corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, y]) => [x * wide, y * high, 0, 0, 0, 1]), triangles: [0, 1, 2, 0, 2, 3]});

export function load({corners, triangles}) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  return {vao, count: triangles.length};
}
