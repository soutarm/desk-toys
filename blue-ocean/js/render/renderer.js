// Draws a frame: particles as soft dots, blurred together, then shaded as liquid with the toys and backdrop behind the glass
import {GRAVITY, MAX_BUBBLES} from '../config.js';
import {settings, state} from '../state.js';
import {px, py, vx, vy, foam, count, W, H, gW, gH, R, MAX_PARTICLES} from '../sim/fluid.js';
import {bubbles} from '../sim/bubbles.js';
import {canvas, gl, loadShaders, buildPrograms, emptyTexture, fillTexture, makeTarget, dropTarget, drawInto} from './webgl.js';
import {loadImages} from './images.js';
import {track} from '../ui/loader.js';
import {paintBackdrop} from './backdrop.js';
import {toyImages, initToys, anyToys, drawToys} from './toys.js';

const DETAIL = 4;                 // texels per cell in the sharp field
const particleData = new Float32Array(MAX_PARTICLES * 4), bubbleData = new Float32Array(MAX_BUBBLES * 4);
let programs, precise, particleBuffer, bubbleBuffer, backdropTexture, videoTexture, videoTime = -1, painted = -1;       // painted: which backdrop is in the texture
let field, soft, softSpare, deep, deepSpare, toyLayer;

// What the first picture needs, then the other toys while someone is already playing, one at a time so nothing stutters
export const loadAssets = () => Promise.all([loadShaders(), ...toyImages().now.map(path => track(loadImages([path])))]);
export async function loadTheRest() {
  for (const path of toyImages().later) await loadImages([path]).catch(() => { });
}

export function initRenderer() {
  field = null;
  precise = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  programs = buildPrograms(); initToys();
  particleBuffer = gl.createBuffer(); bubbleBuffer = gl.createBuffer();
  backdropTexture = emptyTexture(); videoTexture = emptyTexture(); videoTime = -1;
}

// After the window or the quality changes
export function resizeRenderer() {
  if (field) for (const t of [field, soft, softSpare, deep, deepSpare, toyLayer]) dropTarget(t);
  field = makeTarget(gW * DETAIL, gH * DETAIL, precise);
  soft = makeTarget(gW * 2, gH * 2, precise); softSpare = makeTarget(gW * 2, gH * 2, precise);
  deep = makeTarget(gW, gH, precise); deepSpare = makeTarget(gW, gH, precise);
  toyLayer = makeTarget(canvas.width, canvas.height, false);
  painted = -1;
}

const useTexture = (unit, texture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); };
const fullScreen = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
function points(buffer, data, n) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n * 4), gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND);
  gl.disableVertexAttribArray(0);
}

function drawParticles() {
  const {program, at} = programs.particle;
  for (let k = 0, q = 0; k < count; k++) {
    particleData[q++] = px[k]; particleData[q++] = py[k];
    particleData[q++] = Math.min(1, Math.hypot(vx[k], vy[k]) / (260 * R)); particleData[q++] = foam[k];
  }
  drawInto(field); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(program); gl.uniform2f(at.size, gW, gH); gl.uniform1f(at.ps, DETAIL * 3.6);
  gl.blendFunc(gl.ONE, gl.ONE); points(particleBuffer, particleData, count);
}

function blur(from, spare, to, cells) {
  const {program, at} = programs.blur;
  gl.useProgram(program); gl.uniform1i(at.t, 0); gl.uniform2f(at.inset, 1 / gW, 1 / gH);
  drawInto(spare); useTexture(0, from.texture); gl.uniform2f(at.d, cells / gW, 0); fullScreen();
  drawInto(to); useTexture(0, spare.texture); gl.uniform2f(at.d, 0, cells / gH); fullScreen();
}

// Puts the newest camera picture behind the glass. Returns whether there is one.
function drawCamera(at) {
  const {video, live, mirrored, crop} = state.camera;
  if (!live || video.readyState < 2 || !video.videoWidth) { videoTime = -1; return false; }
  if (video.currentTime !== videoTime) { videoTime = video.currentTime; gl.activeTexture(gl.TEXTURE3); fillTexture(videoTexture, video); }
  const turn = deskTurn.turn * Math.PI / 180, c = Math.round(Math.cos(turn)), s = Math.round(Math.sin(turn)), sideways = s !== 0;       // the picture suits the phone, not the page
  const picture = video.videoWidth / video.videoHeight, screen = sideways ? canvas.clientHeight / canvas.clientWidth : canvas.clientWidth / canvas.clientHeight;
  const [a, b] = picture > screen ? [screen / picture, 1] : [1, picture / screen];
  const across = (mirrored ? -a : a) / crop, high = b / crop; gl.uniformMatrix2fv(at.fitv, false, [across * c, high * -s, across * s, high * c]);
  return true;
}

function drawWater(gx, gy, time, toys) {
  const {program, at} = programs.water;
  gl.useProgram(program);
  gl.uniform1f(at.cam, drawCamera(at) ? 1 : 0); gl.uniform1f(at.toys, toys ? 1 : 0);
  const inputs = {a: field.texture, b: soft.texture, c: deep.texture, vid: videoTexture, toy: toyLayer.texture, beach: backdropTexture};
  Object.entries(inputs).forEach(([name, texture], i) => { useTexture(i, texture); gl.uniform1i(at[name], i); });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.uniform2f(at.inset, 1.1 / gW, 1.1 / gH); gl.uniform2f(at.size, W, H); gl.uniform2f(at.px, canvas.width, canvas.height);
  gl.uniform2f(at.g, gx / GRAVITY, gy / GRAVITY); gl.uniform1f(at.time, time % 3600); gl.uniform1f(at.tint, settings.tint);
  fullScreen();
}

function drawBubbles(gx, gy) {
  if (!bubbles.length) return;
  const {program, at} = programs.bubble;
  let q = 0;
  for (const o of bubbles) {
    bubbleData[q++] = o.x; bubbleData[q++] = o.y;
    bubbleData[q++] = o.r * (1 + Math.max(0, .12 - o.life) * 3);                 // swells as it pops
    bubbleData[q++] = Math.min(1, o.life * 7, o.age * 14);
  }
  const pull = Math.hypot(gx, gy), held = pull > GRAVITY * .1, ux = held ? -gx / pull : 0, uy = held ? -gy / pull : 1, n = Math.hypot(1, .35);
  gl.useProgram(program); gl.uniform2f(at.size, W, H); gl.uniform2f(at.px, canvas.width, canvas.height);
  gl.uniform1f(at.tint, settings.tint); gl.uniform2f(at.L, (ux - uy * .35) / n, (uy + ux * .35) / n);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); points(bubbleBuffer, bubbleData, bubbles.length);
}

export function draw(seconds) {
  const {x, y} = state.gravity, toys = anyToys();
  if (painted !== state.backdrop) { painted = state.backdrop; gl.activeTexture(gl.TEXTURE0); fillTexture(backdropTexture, paintBackdrop(painted, canvas.width, canvas.height)); }
  drawParticles();
  if (toys) { drawInto(toyLayer); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); drawToys(programs.toy); }
  blur(field, softSpare, soft, .9); blur(soft, deepSpare, deep, 5 * R);
  drawWater(x, y, seconds, toys);
  drawBubbles(x, y);
}
