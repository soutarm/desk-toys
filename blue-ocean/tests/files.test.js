// Everything the page asks for exists
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {BOATS, FISH, PLANES, PROPELLER} from '../js/toys/catalogue.js';

const here = new URL('../', import.meta.url), has = path => existsSync(new URL(path, here)), read = path => readFileSync(new URL(path, here), 'utf8');

test('every toy has its picture', () => {
  for (const path of [...BOATS, ...FISH, ...PLANES].map(toy => toy.image).concat(PROPELLER)) assert.ok(has(path), path);
});
test('every file named in the page and styles exists', () => {
  for (const [, path] of read('index.html').matchAll(/(?:src|href)="([^"?]+)[^"]*"/g)) assert.ok(has(path), path);
  for (const file of readdirSync(new URL('css/', here))) for (const [, path] of read('css/' + file).matchAll(/url\("\.\.\/([^"]+)"\)/g)) assert.ok(has(path), path);
});
test('every element the code looks up is in the page', () => {
  const ids = new Set([...read('index.html').matchAll(/ id="([^"]+)"/g)].map(m => m[1]));
  for (const folder of ['ui', 'input', 'render']) for (const file of readdirSync(new URL(`js/${folder}/`, here), {recursive: true}).filter(name => name.endsWith('.js')))
    for (const [, id] of read(`js/${folder}/${file}`).matchAll(/(?:\$|getElementById)\('([^']+)'\)/g)) assert.ok(ids.has(id), `${file}: ${id}`);
});
test('every script is listed for early loading, and nothing else is', () => {
  const listed = [...read('index.html').matchAll(/modulepreload" href="([^"?]+)/g)].map(m => m[1]).sort();
  const there = readdirSync(new URL('js/', here), {recursive: true}).filter(file => file.endsWith('.js') && !['main.js', 'watch.js', 'turn.js', 'words.js', 'words-zh.js', 'sound/voice.js'].includes(file)).map(file => 'js/' + file).sort();
  assert.deepEqual(listed, there);
});
