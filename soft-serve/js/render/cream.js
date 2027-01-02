// The ice cream: a swirl for each cone, and the rope in the air. They change shape as they are drawn, so their corners are sent again, but only the new ones.
import {gl} from './webgl.js';
import {EDGE, NOZZLE, SIDE, TOP, falling, landing, strand} from '../sim/pour.js';
import {AROUND, EACH, MOST, ring} from '../sim/swirl.js';

const AIR = 22, RING = AROUND * EACH;                // rings in the rope that is falling
let rope, tubes = new Map(), order; const corners = new Float32Array(AIR * RING);

function tube(rings) {
  const vao = gl.createVertexArray(), buffer = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, rings * RING * 4, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, EACH * 4, i * 12); }
  if (!order) {                                      // which corners make each triangle: the same for every tube
    const triangles = []; for (let k = 0; k < MOST - 1; k++) for (let j = 0; j < AROUND; j++) { const a = k * AROUND + j, b = k * AROUND + (j + 1) % AROUND; triangles.push(a, a + AROUND, b, b, a + AROUND, b + AROUND); }
    order = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order); return {vao, buffer, count: 0, upTo: 0};
}
export function initCream() { order = null; tubes = new Map(); rope = tube(AIR); }

const unit = v => { const d = Math.hypot(...v) || 1; return v.map(n => n / d); };
function send(on) {
  let to = tubes.get(on); if (!to) tubes.set(on, to = tube(MOST)); const rings = Math.min(MOST, on.rings + (on.laying ? 2 : 0)); to.count = Math.max(0, rings - 1) * AROUND * 6;
  if (to.upTo === on.rings && !on.laying) return; const from = Math.max(0, to.upTo - 1) * RING; to.upTo = on.rings;
  gl.bindBuffer(gl.ARRAY_BUFFER, to.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, from * 4, on.corners, from, rings * RING - from);
}
// Call before drawing, once for each picture. on: the one under the nozzle. all: every one that can be seen
export function sendCream(on, all) {
  for (const swirl of all) if (swirl.rings || swirl.laying) send(swirl);
  for (const [swirl, {vao, buffer}] of tubes) if (!all.includes(swirl)) { gl.deleteVertexArray(vao); gl.deleteBuffer(buffer); tubes.delete(swirl); }
  rope.count = 0; if (!falling()) return;
  const end = landing(on), side = [Math.cos(SIDE), 0, Math.sin(SIDE)], across = [-side[2], 0, side[0]], out = Math.hypot(end[0], end[2]), long = NOZZLE - end[1];
  strand(on, AIR).forEach(([down, thick, shares], k) => {             // straight down, then over to where the swirl has got to
    const bend = out * Math.pow(down, 2.4), lean = out * 2.4 * Math.pow(down, 1.4), along = unit([side[0] * lean, -long, side[2] * lean]);
    ring(corners, k, [side[0] * bend, NOZZLE + .02 - long * down, side[2] * bend], across, [across[1] * along[2] - across[2] * along[1], across[2] * along[0] - across[0] * along[2], across[0] * along[1] - across[1] * along[0]], thick, down * 1.3, shares);
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, rope.buffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, corners); rope.count = (AIR - 1) * AROUND * 6;
}
// As [shape, matrix]. x, turn and size: how the cone stands
export function creamAt(swirl, x, turn, size) { const made = tubes.get(swirl), c = Math.cos(turn) * size, s = Math.sin(turn) * size; return made?.count ? [[made, [c, 0, s, 0, 0, size, 0, 0, -s, 0, c, 0, x, TOP + (EDGE - TOP) * size, 0, 1]]] : []; }
export const ropeInAir = () => rope.count ? [[rope, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]]] : [];
