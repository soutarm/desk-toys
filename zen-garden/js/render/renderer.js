// Draws a frame. The sand and rocks are kept as a finished picture, and only the part that has changed is
// drawn again, so a still garden costs almost nothing. The tool and its shadow go on top.
import {settings} from '../state.js';
import {clamp} from '../config.js';
import {W, H, K, nx, ny, height, stone, takeChanged} from '../sim/sand.js';
import {rocks, change} from '../sim/rocks.js';
import {TOOLS} from '../sim/tools.js';
import {hand} from '../sim/hand.js';
import {canvas, gl, loadShaders, buildPrograms, paintedTexture, heightMap, sendHeights, makeTarget, dropTarget, drawInto} from './webgl.js';
import {artOf, paintTool} from './tool-art.js';
import {shades} from './sands.js';

const CLIMB = .62;                          // how high the light stands: about 32 degrees
const SAND_SHADOW = 5, ROCK_SHADOW = 15;    // units round a change that have to be drawn again
const HELD = 5;                             // how high a carried rock or lifted tool is held
let programs, empty, sandMap, stoneMap, picture, art = {}, rockChange = -1, look = '', resting = false;

export const loadAssets = loadShaders;
export function initRenderer() {
  programs = buildPrograms(); empty = gl.createVertexArray(); gl.bindVertexArray(empty);
  sandMap = stoneMap = picture = null; art = {}; look = '';
}
export const sunFrom = degrees => { const a = degrees * Math.PI / 180; return [Math.sin(a), -Math.cos(a), CLIMB]; };       // 0: from the top of the screen, then clockwise

const useTexture = (unit, texture, at) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(at, unit); };
const square = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
const dots = () => canvas.width / W;

function drawRock(rock, sun, {slide = [0, 0], shadow = 0, larger = 1} = {}) {
  const {program, at} = programs.rock;
  gl.useProgram(program); gl.uniform4f(at.place, rock.x, rock.y, rock.r * larger, 0); gl.uniform2f(at.size, W, H); gl.uniform2f(at.slide, ...slide);
  gl.uniform3f(at.look, rock.seed, rock.tone, rock.spin); gl.uniform3f(at.sun, ...sun); gl.uniform3fv(at.tint, shades(settings.sand).tint); gl.uniform1f(at.dots, dots()); gl.uniform1f(at.shadow, shadow);
  square();
}

function drawSand(box, sun) {               // box: what to draw again, in units
  const s = dots(), x0 = Math.max(0, Math.floor(box.x0 * s)), x1 = Math.min(canvas.width, Math.ceil(box.x1 * s)), y0 = Math.max(0, Math.floor(box.y0 * s)), y1 = Math.min(canvas.height, Math.ceil(box.y1 * s));
  if (x1 <= x0 || y1 <= y0) return;
  drawInto(picture); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, canvas.height - y1, x1 - x0, y1 - y0);
  const {program, at} = programs.sand, {tint, fleck} = shades(settings.sand);
  gl.useProgram(program); useTexture(0, sandMap.texture, at.sand); useTexture(1, stoneMap.texture, at.stone);
  gl.uniform2f(at.size, W, H); gl.uniform2f(at.cells, nx, ny); gl.uniform3f(at.sun, ...sun); gl.uniform3fv(at.tint, tint); gl.uniform3fv(at.fleck, fleck); gl.uniform1f(at.dots, s);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (const rock of rocks) if (!rock.held && rock.x + rock.r * 1.4 > box.x0 && rock.x - rock.r * 1.4 < box.x1 && rock.y + rock.r * 1.4 > box.y0 && rock.y - rock.r * 1.4 < box.y1) drawRock(rock, sun);
  gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
}

function drawBall(sun, lift, seen) {
  const {program, at} = programs.ball, {size} = TOOLS[hand.tool], high = lift * HELD;
  gl.useProgram(program); gl.uniform2f(at.size, W, H); gl.uniform3f(at.sun, ...sun); gl.uniform1f(at.dots, dots()); gl.uniform1f(at.seen, seen); gl.uniformMatrix3fv(at.roll, true, hand.roll);
  for (const shadow of [.22 + lift * .2, 0]) {
    const slide = shadow ? (size * .55 + high) : 0;
    gl.uniform4f(at.place, hand.x, hand.y, size * (1 + lift * .06), 0); gl.uniform2f(at.slide, -sun[0] * slide, -sun[1] * slide); gl.uniform1f(at.shadow, shadow); square();
  }
}
function drawTool(sun, lift, seen) {
  const {program, at} = programs.tool, {box, climb} = artOf(hand.tool), painted = art[hand.tool] ||= {dots: 0};
  if (painted.dots !== dots()) {
    const {colours, normals} = paintTool(hand.tool, dots());
    painted.colours = paintedTexture(colours, painted.colours); painted.normals = paintedTexture(normals, painted.normals); painted.dots = dots();
  }
  gl.useProgram(program); useTexture(0, painted.colours, at.paint); useTexture(1, painted.normals, at.facing);
  gl.uniform4f(at.box, ...box); gl.uniform4f(at.pose, hand.x, hand.y, hand.angle, 1 + lift * .05); gl.uniform2f(at.size, W, H); gl.uniform2f(at.climb, climb[0] + lift * HELD, climb[1]);
  gl.uniform3f(at.sun, ...sun); gl.uniform1f(at.seen, seen);
  for (const shadow of [dots() * .3, 0]) { const far = shadow ? 1.3 : 0; gl.uniform2f(at.slide, -sun[0] * far, -sun[1] * far); gl.uniform1f(at.shadow, shadow); square(); }
}

export function draw() {
  const sun = sunFrom(settings.light);
  let fresh = false;
  if (!sandMap || sandMap.width !== nx || sandMap.height !== ny) {
    if (sandMap) { dropTarget(sandMap); dropTarget(stoneMap); }
    sandMap = heightMap(nx, ny); stoneMap = heightMap(nx, ny); fresh = true;
  }
  if (!picture || picture.width !== canvas.width || picture.height !== canvas.height) { if (picture) dropTarget(picture); picture = makeTarget(canvas.width, canvas.height); fresh = true; }
  const wanted = settings.sand + ',' + settings.light; if (wanted !== look) { look = wanted; fresh = true; }

  const box = takeChanged(), rocksMoved = rockChange !== change.count, everything = {x0: 0, y0: 0, x1: nx - 1, y1: ny - 1};
  if (fresh || rocksMoved) { sendHeights(stoneMap, stone, everything); rockChange = change.count; }
  if (fresh) { sendHeights(sandMap, height, everything); drawSand({x0: 0, y0: 0, x1: W, y1: H}, sun); }
  else if (box) {
    sendHeights(sandMap, height, box);
    const room = rocksMoved ? ROCK_SHADOW : SAND_SHADOW;
    drawSand({x0: box.x0 / K - room, y0: box.y0 / K - room, x1: (box.x1 + 1) / K + room, y1: (box.y1 + 1) / K + room}, sun);
  }

  const held = rocks.find(rock => rock.held), still = !fresh && !box && !rocksMoved && hand.seen <= 0 && !held;
  if (still && resting) return;             // the last frame is still right
  resting = still;
  drawInto(null); gl.useProgram(programs.copy.program); useTexture(0, picture.texture, programs.copy.at.picture); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (held) { const far = HELD * .9; drawRock(held, sun, {slide: [-sun[0] * far, -sun[1] * far], shadow: .28}); drawRock(held, sun, {larger: 1.06}); }
  if (hand.seen > 0) (TOOLS[hand.tool].size ? drawBall : drawTool)(sun, hand.lift, clamp(hand.seen, 0, 1));
  gl.disable(gl.BLEND);
}
