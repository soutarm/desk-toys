// The desk: its Options, and its music
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {toys} from './stamp.js';
import {Voice} from '../js/sound/voice.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8');
test('every toy reads the desk\u2019s Options in the same way', () => { const first = toys()[0]; for (const toy of toys()) assert.equal(read(toy + '/js/desk.js'), read(first + '/js/desk.js'), toy); });
test('everything Options names is on the desk', () => { const page = read('index.html'); for (const [, id] of read('js/options.js').matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(page.includes(`id="${id}"`), id); for (const [, path] of read('css/options.css').matchAll(/url\("\.\.\/([^"]+)/g)) assert.ok(existsSync(new URL(path, root)), path); });

function listen(news, seconds) {                // the loudest moment and the average, for each second
  const rate = 24000, voice = new Voice(rate), out = []; voice.hear(news);
  for (let s = 0; s < seconds; s++) {
    let top = 0, sum = 0, n = 0;
    for (let i = 0; i < rate; i += 128) { const left = new Float32Array(128), right = new Float32Array(128); voice.play(left, right); for (const v of [...left, ...right]) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); sum += v * v; n++; } }
    out.push({top, average: Math.sqrt(sum / n)});
  }
  return {out, voice};
}
test('the music keeps going, and is never harsh or silent', () => {
  const {out} = listen({music: 1}, 200); for (const [s, {top, average}] of out.entries()) if (s > 1) assert.ok(top < .8 && average > .004 && average < .2, `second ${s}: ${top.toFixed(2)} ${average.toFixed(4)}`);
});
test('it stops when asked, and picking up a toy is heard without it', () => {
  const {voice} = listen({music: 1}, 4); voice.hear({music: 0}); let last = 0; for (let i = 0; i < 24000 * 6 / 128; i++) { const a = new Float32Array(128), b = new Float32Array(128); voice.play(a, b); last = Math.max(...a); } assert.ok(Math.abs(last) < .004, 'left ' + last);
  for (const toy of toys()) assert.ok(listen({play: toy}, 1).out[0].top > .15, toy);
});
