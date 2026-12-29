// Small helpers around WebGL 2
import {track} from '../ui/loader.js';

export const canvas = document.getElementById('tank');
export const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});

// Shaders live in their own files, fetched once at the start
const PAIRS = {
  particle: ['particle.vert', 'particle.frag'],
  toy: ['toy.vert', 'toy.frag'],
  bubble: ['bubble.vert', 'bubble.frag'],
  blur: ['fullscreen.vert', 'blur.frag'],
  water: ['fullscreen.vert', 'water.frag']
};
const USES_DYE = ['bubble.frag', 'water.frag'];
const sources = {};

export async function loadShaders() {
  await Promise.all([...new Set(['dye.glsl', ...Object.values(PAIRS).flat()])].map(file => track((async () => {
    const reply = await fetch(new URL('../../shaders/' + file, import.meta.url) + new URL(import.meta.url).search);          // the same version as this script
    if (!reply.ok) throw Error('Could not load ' + file);
    sources[file] = await reply.text();
  })())));
}

// Returns {name: {program, at}}, where at holds the uniform locations by name
export function buildPrograms() {
  return Object.fromEntries(Object.entries(PAIRS).map(([name, files]) => {
    const program = gl.createProgram();
    files.forEach((file, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n' + (USES_DYE.includes(file) ? sources['dye.glsl'] : '') + sources[file]);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(file + ': ' + gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    });
    gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
    const at = {};
    for (let i = 0, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const {name} = gl.getActiveUniform(program, i); at[name] = gl.getUniformLocation(program, name);
    }
    return [name, {program, at}];
  }));
}

const smoothAndClamped = () => {
  for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
  for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
};

// A texture to fill later, one black dot until then
export function emptyTexture() {
  const texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
  smoothAndClamped(); return texture;
}

// Puts a picture, canvas or video frame into a texture, the right way up for full-window use
export function fillTexture(texture, source) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
}

// A see-through picture that will be drawn at many sizes
export function pictureTexture(source, texture = gl.createTexture()) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  smoothAndClamped(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  return texture;
}

// Somewhere to draw other than the screen. precise: 16 bits per channel, where the device can draw to that.
export function makeTarget(width, height, precise) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (precise) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  smoothAndClamped();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return {texture, frame, width, height};
}
export const dropTarget = t => { gl.deleteTexture(t.texture); gl.deleteFramebuffer(t.frame); };
export const drawInto = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.frame); gl.viewport(0, 0, t.width, t.height); };
