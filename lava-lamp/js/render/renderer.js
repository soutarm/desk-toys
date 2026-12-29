// Draws a frame: the wax as soft dots, a very soft copy to tell how thick it is, then the lamp in one pass
import {MAX_WAX} from '../config.js';
import {settings, state} from '../state.js';
import {shapeLamp} from '../shape.js';
import {px, py, heat, count, W, H} from '../sim/wax.js';
import {canvas, gl, loadShaders, buildPrograms, paintedTexture, makeTarget, dropTarget, drawInto} from './webgl.js';
import {paintMetal} from './metal.js';
import {rgb, warmer, waxShades, liquidShades} from './colours.js';

const DETAIL = 3, SOFT_DETAIL = 1.5;        // texels to one of the simulation's units
const DOT = 4.5;                            // how far a dot reaches, in the same units
const dots = new Float32Array(MAX_WAX * 3);
let programs, precise, buffer, metal, field, soft, spare, builtFor = '', paintedFor = '';

export const loadAssets = loadShaders;

export function initRenderer() {
  precise = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  programs = buildPrograms(); buffer = gl.createBuffer(); metal = undefined; field = null; builtFor = paintedFor = '';
}

// Keeps the targets and the painted metal the right size and colour
function prepare() {
  const size = [W, H].map(n => n.toFixed(2)).join();
  if (size !== builtFor) {
    if (field) for (const t of [field, soft, spare]) dropTarget(t);
    field = makeTarget(Math.ceil(W * DETAIL), Math.ceil(H * DETAIL), precise);
    soft = makeTarget(Math.ceil(W * SOFT_DETAIL), Math.ceil(H * SOFT_DETAIL), precise); spare = makeTarget(soft.width, soft.height, precise);
    builtFor = size;
  }
  const paint = [canvas.width, canvas.height, settings.waxHue].join();
  if (paint !== paintedFor) {
    const glow = 'rgb(' + rgb(warmer(settings.waxHue, 30), 1, .6).map(c => Math.round(c * 255)).join() + ')';
    metal = paintedTexture(paintMetal(canvas.width, canvas.height, canvas.width / canvas.clientWidth, glow), metal); paintedFor = paint;
  }
}

const useTexture = (unit, texture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); };
const fullScreen = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

function drawWax() {
  const {program, at} = programs.particle;
  for (let k = 0, q = 0; k < count; k++) { dots[q++] = px[k]; dots[q++] = py[k]; dots[q++] = heat[k]; }
  drawInto(field); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program); gl.uniform2f(at.size, W, H); gl.uniform1f(at.dot, DOT * 2 * DETAIL);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, dots.subarray(0, count * 3), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, count); gl.disable(gl.BLEND);
  gl.disableVertexAttribArray(0);
}

function soften(reach) {
  const {program, at} = programs.blur;
  gl.useProgram(program); gl.uniform1i(at.picture, 0);
  drawInto(spare); useTexture(0, field.texture); gl.uniform2f(at.reach, reach / W, 0); fullScreen();
  drawInto(soft); useTexture(0, spare.texture); gl.uniform2f(at.reach, 0, reach / H); fullScreen();
}

function drawLamp(seconds) {
  const {program, at} = programs.lamp, {finger} = state, h = canvas.clientHeight, {glass} = shapeLamp(canvas.clientWidth, h);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(program);
  Object.entries({field: field.texture, soft: soft.texture, metal}).forEach(([name, texture], i) => { useTexture(i, texture); gl.uniform1i(at[name], i); });
  gl.uniform2f(at.glass, 1 - (glass.top + glass.height) / h, glass.height / h); gl.uniform2f(at.size, W, H);
  gl.uniform1f(at.time, seconds % 3600); gl.uniform3f(at.finger, finger.x, finger.y, finger.glow); gl.uniform1f(at.heat, settings.heat);
  const wax = waxShades(settings.waxHue), liquid = liquidShades(settings.liquidHue);
  gl.uniform3fv(at.waxDeep, wax.deep); gl.uniform3fv(at.waxMiddle, wax.middle); gl.uniform3fv(at.waxBright, wax.bright);
  gl.uniform3fv(at.liquidLow, liquid.low); gl.uniform3fv(at.liquidMiddle, liquid.middle); gl.uniform3fv(at.liquidHigh, liquid.high);
  fullScreen();
}

export function draw(seconds) {
  prepare(); drawWax(); soften(3.6); drawLamp(seconds);
}
