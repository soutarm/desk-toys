// Small helpers around WebGL 2

export const canvas = document.getElementById('garden');
export const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});

// Shaders live in their own files, fetched once at the start. Fragment shaders get the noise functions put in front.
const PARTS = {
  sand: ['fullscreen.vert', 'sand.frag'],
  copy: ['fullscreen.vert', 'copy.frag'],
  rock: ['rock.vert', 'rock.frag'],
  tool: ['tool.vert', 'tool.frag'],
  ball: ['rock.vert', 'ball.frag']
};
const NOISE = 'noise.glsl';
const sources = {};

export async function loadShaders() {
  await Promise.all([...new Set([NOISE, ...Object.values(PARTS).flat()])].map(async file => {
    const reply = await fetch(new URL('../../shaders/' + file, import.meta.url) + new URL(import.meta.url).search);
    if (!reply.ok) throw Error('Could not load ' + file);
    sources[file] = await reply.text();
  }));
}

// Returns {name: {program, at}}, where at holds the uniform locations by name
export function buildPrograms() {
  return Object.fromEntries(Object.entries(PARTS).map(([name, files]) => {
    const program = gl.createProgram();
    files.forEach((file, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n' + (i ? sources[NOISE] : '') + sources[file]);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(file + ': ' + gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    const at = {};
    for (let i = 0, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const {name} = gl.getActiveUniform(program, i); at[name] = gl.getUniformLocation(program, name);
    }
    return [name, {program, at}];
  }));
}

const smoothAndClamped = shrunk => {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, shrunk || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
};

// Puts a painted canvas with see-through parts into a texture, with smaller copies for soft shadows
export function paintedTexture(source, texture = gl.createTexture()) {
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D); smoothAndClamped(gl.LINEAR_MIPMAP_LINEAR); return texture;
}

// A map of heights, one number to a cell, and a way to send only the part that has changed
export function heightMap(width, height) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, width, height, 0, gl.RED, gl.FLOAT, null);
  smoothAndClamped(); return {texture, width, height};
}
export function sendHeights(map, numbers, {x0, y0, x1, y1}) {
  gl.bindTexture(gl.TEXTURE_2D, map.texture);
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, map.width); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1, gl.RED, gl.FLOAT, numbers, x0 + y0 * map.width);
  gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
}

// Somewhere to draw other than the screen
export function makeTarget(width, height) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  smoothAndClamped();
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return {texture, frame, width, height};
}
export const dropTarget = t => { gl.deleteTexture(t.texture); if (t.frame) gl.deleteFramebuffer(t.frame); };
export const drawInto = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.frame : null); gl.viewport(0, 0, t ? t.width : canvas.width, t ? t.height : canvas.height); };
