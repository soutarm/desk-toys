// Everything the page asks for exists, and the page keeps to itself
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';

const here = new URL('../', import.meta.url), has = path => existsSync(new URL(path, here)), read = path => readFileSync(new URL(path, here), 'utf8');
const scripts = readdirSync(new URL('js/', here), {recursive: true}).filter(file => file.endsWith('.js')).map(file => 'js/' + file);

test('every file named in the page and styles exists', () => {
  for (const [, path] of read('index.html').matchAll(/(?:src|href)="([^"?]+)[^"]*"/g)) assert.ok(has(path), path);
  for (const file of readdirSync(new URL('css/', here))) for (const [, path] of read('css/' + file).matchAll(/url\("\.\.\/([^"]+)"\)/g)) assert.ok(has(path), path);
});
test('every shader the code loads exists', () => {
  for (const [, file] of read('js/render/webgl.js').matchAll(/'([\w-]+\.(?:vert|frag))'/g)) assert.ok(has('shaders/' + file), file);
});
test('every element the code looks up is in the page', () => {
  const ids = new Set([...read('index.html').matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
  for (const file of scripts) for (const [, id] of read(file).matchAll(/(?:\$|getElementById)\('([^']+)'\)/g)) assert.ok(ids.has(id), `${file}: ${id}`);
});
test('scripts only import files from this toy, and they exist', () => {
  for (const file of scripts) for (const [, path] of read(file).matchAll(/from '([^']+)'/g)) {
    const target = new URL(path, new URL(file, here));
    assert.ok(target.href.startsWith(here.href) && existsSync(target), `${file}: ${path}`);
  }
});
test('the simulation knows nothing about drawing, sensors or menus', () => {
  for (const file of scripts.filter(file => file.startsWith('js/sim/'))) assert.doesNotMatch(read(file), /\.\.\/(render|input|ui|state|device)|document|window/, file);
});
test('every script is listed for early loading, and nothing else is', () => {
  const listed = [...read('index.html').matchAll(/modulepreload" href="([^"?]+)/g)].map(m => m[1]).sort();
  const there = readdirSync(new URL('js/', here), {recursive: true}).filter(file => file.endsWith('.js') && !['main.js', 'watch.js', 'turn.js', 'words.js', 'words-zh.js', 'sound/voice.js'].includes(file)).map(file => 'js/' + file).sort();
  assert.deepEqual(listed, there);
});
