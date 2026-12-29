// Draws a frame: the wax as soft dots, a very soft copy to tell how thick it is, then the lamp and the room in one pass
import {MAX_WAX} from '../config.js';
import {settings, state} from '../state.js';
import {LAMPS, bottle} from '../lamps.js';
import {layOut} from '../layout.js';
import {px, py, heat, count, W, H} from '../sim/wax.js';
import {blobOf} from '../sim/blobs.js';
import {canvas, gl, loadShaders, buildPrograms, paintedTexture, makeTarget, dropTarget, drawInto} from './webgl.js';
import {paintMetal} from './metal.js';
import {paintRoom} from './room.js';
import {waxShades, lightShades} from './colours.js';

const SHARP = 3;                            // texels to one of the simulation's units, for blobs of size 1. Bigger blobs need more.
const DOT = 4.5;                            // how far a dot reaches, in the same units
const dots = new Float32Array(MAX_WAX * 4);
// How far back in the liquid each bit of wax is, 0 to 1. Every blob has its own place, and wax eases to it when blobs join or part.
const back = new Float32Array(MAX_WAX), backOf = blob => blob ? blob * 37 % 64 / 64 : .3;
let programs, precise, buffer, metal, room, field, soft, spare, builtFor = '', paintedFor = '';
let detail = SHARP, lamp, place, outline;                   // the lamp on show, where it stands, and the shape of its glass

export const loadAssets = loadShaders;

export function initRenderer() {
  precise = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  programs = buildPrograms(); buffer = gl.createBuffer(); metal = room = undefined; field = null; builtFor = paintedFor = '';
}

// Keeps the targets and the painted parts the right size, and the right lamp
function prepare() {
  detail = SHARP * settings.size;
  const size = [W, H].map(n => n.toFixed(2)).join(), softer = detail / 2;
  if (size !== builtFor) {
    if (field) for (const t of [field, soft, spare]) dropTarget(t);
    field = makeTarget(Math.ceil(W * detail), Math.ceil(H * detail), precise);
    soft = makeTarget(Math.ceil(W * softer), Math.ceil(H * softer), precise); spare = makeTarget(soft.width, soft.height, precise);
    builtFor = size;
  }
  const paint = [canvas.width, canvas.height, settings.lamp].join();
  if (paint !== paintedFor) {
    lamp = LAMPS[settings.lamp]; place = layOut(canvas.clientWidth, canvas.clientHeight, lamp);
    const sharp = canvas.width / canvas.clientWidth, {sides, width} = bottle(lamp);
    room = paintedTexture(paintRoom(canvas.width, canvas.height, sharp, place), room);
    metal = paintedTexture(paintMetal(canvas.width, canvas.height, sharp, place, lamp), metal);
    outline = Float32Array.from(sides, half => half * 2 / width); paintedFor = paint;
  }
}

const useTexture = (unit, texture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); };
const fullScreen = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

function drawWax() {
  const {program, at} = programs.particle;
  for (let k = 0, q = 0; k < count; k++) { dots[q++] = px[k]; dots[q++] = py[k]; dots[q++] = heat[k]; dots[q++] = back[k] += (backOf(blobOf[k]) - back[k]) * .02; }
  drawInto(field); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program); gl.uniform2f(at.size, W, H); gl.uniform1f(at.dot, DOT * 2 * detail);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, dots.subarray(0, count * 4), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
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
  const {program, at} = programs.lamp, {glass, stands, desk, scale} = place;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.useProgram(program);
  Object.entries({field: field.texture, soft: soft.texture, metal, room}).forEach(([name, texture], i) => { useTexture(i, texture); gl.uniform1i(at[name], i); });
  gl.uniform2f(at.page, canvas.clientWidth, canvas.clientHeight); gl.uniform4f(at.glass, glass.left, glass.top, glass.width, glass.height);
  gl.uniform1fv(at['outline[0]'], outline); gl.uniform3f(at.stand, stands, desk, scale * lamp.wide / 2);
  gl.uniform2f(at.size, W, H); gl.uniform1f(at.time, seconds % 3600); gl.uniform1f(at.heat, settings.heat);
  gl.uniform3fv(at['fingers[0]'], state.fingers.flatMap(({x, y, glow}) => [x, y, glow]));
  const wax = waxShades(settings.waxHue), light = lightShades(settings.lightHue);
  gl.uniform3fv(at.waxDeep, wax.deep); gl.uniform3fv(at.waxMiddle, wax.middle); gl.uniform3fv(at.waxBright, wax.bright);
  gl.uniform3fv(at.liquidLow, light.low); gl.uniform3fv(at.liquidMiddle, light.middle); gl.uniform3fv(at.liquidHigh, light.high);
  gl.uniform3fv(at.light, light.room);
  fullScreen();
}

export function draw(seconds) {
  prepare(); drawWax(); soften(3.6); drawLamp(seconds);
}
