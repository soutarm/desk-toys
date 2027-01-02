// The ice cream: the swirl on the cone, and the rope in the air. Both change shape as they are drawn, so their corners are sent again, but only the new ones.
import {gl} from './webgl.js';
import {EDGE, NOZZLE, SIDE, falling, landing, strand} from '../sim/pour.js';
import {AROUND, EACH, MOST, ring} from '../sim/swirl.js';

const AIR = 22, RING = AROUND * EACH;                // rings in the rope that is falling
let swirl, rope, sent = null, upTo = 0; const corners = new Float32Array(AIR * RING);

function tube(rings) {
  const vao = gl.createVertexArray(), buffer = gl.createBuffer(), triangles = []; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, rings * RING * 4, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, EACH * 4, i * 12); }
  for (let k = 0; k < rings - 1; k++) for (let j = 0; j < AROUND; j++) { const a = k * AROUND + j, b = k * AROUND + (j + 1) % AROUND; triangles.push(a, a + AROUND, b, b, a + AROUND, b + AROUND); }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW); return {vao, buffer, count: 0};
}
export function initCream() { swirl = tube(MOST); rope = tube(AIR); sent = null; }

const unit = v => { const d = Math.hypot(...v) || 1; return v.map(n => n / d); };
// Call before drawing, once for each picture
export function sendCream(on) {
  if (on !== sent) { sent = on; upTo = 0; }
  const rings = on.rings ? Math.min(MOST, on.rings + (on.laying ? 2 : 0)) : 0; swirl.count = Math.max(0, rings - 1) * AROUND * 6;
  if (rings) { const from = Math.max(0, Math.min(upTo, on.rings) - 1) * RING; gl.bindBuffer(gl.ARRAY_BUFFER, swirl.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, from * 4, on.corners, from, rings * RING - from); upTo = on.rings; }
  rope.count = 0; if (!falling()) return;
  const end = landing(on), side = [Math.cos(SIDE), 0, Math.sin(SIDE)], across = [-side[2], 0, side[0]], out = Math.hypot(end[0], end[2]), long = NOZZLE - end[1];
  strand(on, AIR).forEach(([down, thick, shares], k) => {             // straight down, then over to where the swirl has got to
    const bend = out * Math.pow(down, 2.4), lean = out * 2.4 * Math.pow(down, 1.4), along = unit([side[0] * lean, -long, side[2] * lean]);
    ring(corners, k, [side[0] * bend, NOZZLE + .02 - long * down, side[2] * bend], across, [across[1] * along[2] - across[2] * along[1], across[2] * along[0] - across[0] * along[2], across[0] * along[1] - across[1] * along[0]], thick, down * 1.3, shares);
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, rope.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, corners); rope.count = (AIR - 1) * AROUND * 6;
}
// What there is to draw, as [shape, matrix]. turn and x: how the cone stands
export function creamAt(x, turn) {
  const c = Math.cos(turn), s = Math.sin(turn), list = []; if (swirl.count) list.push([swirl, [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, x, EDGE, 0, 1]]); if (rope.count) list.push([rope, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]]); return list;
}
