// Draws the ice cream: a ridged tube through the beads of each rope, closed at both ends. Only the part that has changed is worked out and sent again.
import {gl} from './webgl.js';
import {smooth} from '../config.js';
import {SCOOPS, scoops} from '../looks.js';
import {LINK, MOST, THICK, cream} from '../sim/cream.js';

const AROUND = 15, EACH = 9, RING = AROUND * EACH, RIDGES = 5, DEEP = .1, TAU = 2 * Math.PI, PER = 2;       // PER: rings for each bead, one on it and one half way to the next
const sides = new Float32Array(MOST * 3), even = new Float32Array(MOST * 3), corners = new Float32Array(MOST * PER * RING), circle = Array.from({length: AROUND}, (_, j) => { const a = j / AROUND * TAU, wave = 1 + DEEP * Math.cos(a * RIDGES); return [Math.cos(a), Math.sin(a), wave, DEEP * RIDGES * Math.sin(a * RIDGES) / wave]; });
let vao, buffer;
export function initCream() {
  vao = gl.createVertexArray(); buffer = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, corners.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, EACH * 4, i * 12); }
  const order = new Uint32Array((MOST * PER - 1) * AROUND * 6); let n = 0;
  for (let k = 0; k < MOST * PER - 1; k++) for (let j = 0; j < AROUND; j++) { const a = k * AROUND + j, b = k * AROUND + (j + 1) % AROUND; order.set([a, a + AROUND, b, b, a + AROUND, b + AROUND], n); n += 6; }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW); cream.from = 0; cream.to = Math.max(0, cream.n - 1);
}
// The colour at a place round the rope, where a place is 0 to 1. Several together make stripes. It keeps the colours it was poured in.
const mixed = [0, 0, 0], paint = SCOOPS.map((_, i) => scoops(i));
function stripes(c, k, place, three) {
  const total = c[k] + c[k + 1] + c[k + 2] || 1; let from = 0, r = 0, g = 0, b = 0, sum = 0;
  for (let i = 0; i < 3; i++) { const wide = c[k + i] / total, middle = from + wide / 2; from += wide; let away = Math.abs(place - middle); away = Math.min(away, 1 - away); const much = wide > .999 ? 1 : wide < .001 ? 0 : 1 - smooth(wide / 2 - .05, wide / 2 + .05, away); r += three[i][0] * much; g += three[i][1] * much; b += three[i][2] * much; sum += much; }
  mixed[0] = r / sum; mixed[1] = g / sum; mixed[2] = b / sum;
}
// One ring: where, the way the rope goes, a direction across it, how thick, and which bead it belongs to
function ring(k, x, y, z, tx, ty, tz, sx, sy, sz, thick, bead) {
  const ux = ty * sz - tz * sy, uy = tz * sx - tx * sz, uz = tx * sy - ty * sx, c0 = Math.cos(bead * LINK * 1.5), s0 = Math.sin(bead * LINK * 1.5), three = paint[cream.set[bead]]; let n = k * RING;
  for (let j = 0; j < AROUND; j++) {
    const [ca, sa, wave, lean] = circle[j], c = ca * c0 - sa * s0, s = sa * c0 + ca * s0, a = c * wave * thick, b = s * wave * thick, p = c - lean * s, q = s + lean * c; stripes(cream.colours, bead * 3, j / AROUND, three);
    corners[n] = x + sx * a + ux * b; corners[n + 1] = y + sy * a + uy * b; corners[n + 2] = z + sz * a + uz * b; corners[n + 3] = sx * p + ux * q; corners[n + 4] = sy * p + uy * q; corners[n + 5] = sz * p + uz * q; corners[n + 6] = mixed[0]; corners[n + 7] = mixed[1]; corners[n + 8] = mixed[2]; n += EACH;
  }
}
// Call before drawing, once for each picture
export function sendCream() {
  const {n, at: raw, joined} = cream, at = even; if (!n || cream.to < 0) return;
  let from = Math.max(0, cream.from - 2), to = Math.min(n - 1, cream.to + 2); while (to < n - 1 && joined[to + 1]) to++;            // the directions across the rope are handed on from bead to bead, so go on to its end
  for (let i = Math.max(0, from - 2); i <= Math.min(n - 1, to + 2); i++) { const a = i * 3, p = joined[i] && i > 0 ? a - 3 : a, q = i < n - 1 && joined[i + 1] ? a + 3 : a, ends = p === a || q === a; for (let k = 0; k < 3; k++) even[a + k] = ends ? raw[a + k] : (raw[p + k] + raw[q + k]) * .25 + raw[a + k] * .5; }        // evened out, so that it bends smoothly
  for (let i = from; i <= to; i++) {
    const a = i * 3, back = joined[i] && i > 0, on = i < n - 1 && joined[i + 1], p = back ? a - 3 : a, q = on ? a + 3 : a; let tx = at[q] - at[p], ty = at[q + 1] - at[p + 1], tz = at[q + 2] - at[p + 2], d = Math.hypot(tx, ty, tz); if (d < 1e-4) { tx = 0; ty = -1; tz = 0; d = 1; } tx /= d; ty /= d; tz /= d;
    let sx = back ? sides[a - 3] : Math.abs(tx) < .8 ? 1 : 0, sy = back ? sides[a - 2] : 0, sz = back ? sides[a - 1] : Math.abs(tx) < .8 ? 0 : 1, dot = sx * tx + sy * ty + sz * tz; sx -= tx * dot; sy -= ty * dot; sz -= tz * dot; d = Math.hypot(sx, sy, sz) || 1; sx /= d; sy /= d; sz /= d; sides[a] = sx; sides[a + 1] = sy; sides[a + 2] = sz;
    const thin = back && on ? 1 : .86;
    ring(i * 2, at[a] - (back ? 0 : tx * THICK * .55), at[a + 1] - (back ? 0 : ty * THICK * .55), at[a + 2] - (back ? 0 : tz * THICK * .55), tx, ty, tz, sx, sy, sz, back ? THICK * thin : 0, i);
    if (on) { const e = i < n - 2 && joined[i + 2] ? q + 3 : q; const m = k => (9 * (at[a + k] + at[q + k]) - at[p + k] - at[e + k]) / 16; ring(i * 2 + 1, m(0), m(1), m(2), tx, ty, tz, sx, sy, sz, THICK, i); }
    else { const far = back ? THICK * .6 : THICK * .4; ring(i * 2 + 1, at[a] + tx * far, at[a + 1] + ty * far, at[a + 2] + tz * far, tx, ty, tz, sx, sy, sz, 0, i); }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferSubData(gl.ARRAY_BUFFER, from * PER * RING * 4, corners, from * PER * RING, (to - from + 1) * PER * RING); cream.from = Infinity; cream.to = -1;
}
// The parts of it that can be seen, as [vao, first index, how many]
export function inSight(shift, far) {
  const list = []; let start = -1; for (let i = 0; i <= cream.n; i++) { const seen = i < cream.n && Math.abs(cream.at[i * 3] + shift) < far; if (seen && start < 0) start = i; else if (!seen && start >= 0) { list.push({vao, first: start * PER * AROUND * 6 * 4, count: ((i - start) * PER - 1) * AROUND * 6, type: gl.UNSIGNED_INT}); start = -1; } } return list;
}
