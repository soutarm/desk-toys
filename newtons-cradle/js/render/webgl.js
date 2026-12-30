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

// Turns the shaders into something the graphics card can run: {program, at}, where at holds the uniform locations by name.
// extra goes above every shader. This can take a long time on an old computer, so where the browser allows, it goes on in the background.
export async function buildProgram(name, extra = '') {
  const behind = gl.getExtension('KHR_parallel_shader_compile'), program = gl.createProgram();
  const shaders = PAIRS[name].map((file, i) => {
    const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
    gl.shaderSource(shader, '#version 300 es\nprecision highp float;\nprecision highp sampler2D;\n' + extra + sources[file]); gl.compileShader(shader); gl.attachShader(program, shader); return shader;
  });
  gl.linkProgram(program);
  while (behind && !gl.isContextLost() && !gl.getProgramParameter(program, behind.COMPLETION_STATUS_KHR)) await new Promise(done => setTimeout(done, 40));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw Error(shaders.map(shader => gl.getShaderInfoLog(shader)).join(' ').trim() || gl.getProgramInfoLog(program));
  const at = {};
  for (let i = 0, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i < n; i++) { const {name} = gl.getActiveUniform(program, i); at[name] = gl.getUniformLocation(program, name); }
  return {program, at};
}
