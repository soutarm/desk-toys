// Small helpers around WebGL 2
import {track} from '../ui/loader.js';

export const canvas = document.getElementById('lamp');
export const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});

// Shaders live in their own files, fetched once at the start
const PAIRS = {
  particle: ['particle.vert', 'particle.frag'],
  blur: ['fullscreen.vert', 'blur.frag'],
  lamp: ['fullscreen.vert', 'lamp.frag']
};
const sources = {};

export async function loadShaders() {
  await Promise.all([...new Set(Object.values(PAIRS).flat())].map(file => track((async () => {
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
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n' + sources[file]);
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

// Puts a painted canvas with see-through parts into a texture, the right way up for full-window use
export function paintedTexture(source, texture = gl.createTexture()) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  smoothAndClamped(); return texture;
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
