// Small helpers around WebGL 2
import {track} from '../ui/loader.js';

export const canvas = document.getElementById('cradle');
export const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});

// Shaders live in their own files, fetched once at the start
const PAIRS = {cradle: ['fullscreen.vert', 'cradle.frag']};
const sources = {};

export async function loadShaders() {
  await Promise.all([...new Set(Object.values(PAIRS).flat())].map(file => track((async () => {
    const reply = await fetch(new URL('../../shaders/' + file, import.meta.url) + new URL(import.meta.url).search);          // the same version as this script
    if (!reply.ok) throw Error('Could not load ' + file);
    sources[file] = await reply.text();
  })())));
}

// Returns {name: {program, at}}, where at holds the uniform locations by name
// extra: put above every shader
export function buildPrograms(extra = '') {
  return Object.fromEntries(Object.entries(PAIRS).map(([name, files]) => {
    const program = gl.createProgram();
    files.forEach((file, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n' + extra + sources[file]);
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
