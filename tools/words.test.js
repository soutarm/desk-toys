// Everything that can be read has its Chinese, and every page swaps it in the same way
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {toys} from './stamp.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8'), places = ['', ...toys().map(toy => toy + '/')];
const SAME = new Set(['English', '\u4e2d\u6587', 'iPhone']);               // the same in both
const PARTS = new Set(['Hello ', 'Desk', 'Could not load ', 'NotFoundError']);       // only ever part of something, or for whoever mends it
const list = place => { const window = {}; runInNewContext(read(place + 'js/words-zh.js'), {window}); return window.deskWordsZh; };
const known = ({words, patterns}, text) => SAME.has(text) || PARTS.has(text) || Object.hasOwn(words, text) || Object.hasOwn(words, text.toLowerCase()) || patterns.some(([pattern]) => pattern.test(text));
// what is written in a page: its text, and the names of its buttons
function inPage(page) {
  page = page.replace(/<!--[^]*?-->|<script[^]*?<\/script>|<style[^]*?<\/style>/g, ''); const found = [...page.matchAll(/>([^<>]*[A-Za-z]{2}[^<>]*)</g)].map(m => m[1]);
  for (const [, , text] of page.matchAll(/(aria-label|title|placeholder|alt)="([^"]*[A-Za-z]{2}[^"]*)"/g)) found.push(text); return found.map(text => text.trim().replace(/&amp;/g, '&'));
}
// what the scripts can say: messages, and the names of things to choose from
function inScripts(place) {
  const found = [], files = readdirSync(new URL(place + 'js/', root), {recursive: true}).filter(file => file.endsWith('.js') && !/^words/.test(file)).map(file => place + 'js/' + file);
  for (const file of files) { const code = read(file).replace(/\\u2019/g, '\u2019');
    for (const pattern of [/\b(?:say|fail|tell)\([^'\n;]{0,60}'([A-Z][^']+)'/g, /name: '([A-Z][^']+)'/g, /'([A-Z][a-z][^'\n]* [^'\n]*[.?])'/g, /(?:title|label)', '([A-Z][^']+)'/g, /textContent = [^'\n;]*\? '([A-Z][^']+)' : '([A-Z][^']+)'/g, /\['([A-Z][a-z][^']+)', ?[a-z'(]/g]) for (const [, ...texts] of code.matchAll(pattern)) found.push(...texts.filter(Boolean));
    for (const [, hues] of code.matchAll(/HUES = \[([^\]]+)/g)) found.push(...[...hues.matchAll(/'([^']+)'/g)].map(m => m[1])); }
  return found;
}
test('the desk and every toy swap words in the same way', () => { for (const place of places) assert.equal(read(place + 'js/words.js'), read('js/words.js'), place); });
for (const place of places) test(`${place || 'the desk'}: everything that can be read has its Chinese`, () => { const words = list(place); assert.deepEqual([...new Set([...inPage(read(place + 'index.html')), ...inScripts(place)])].filter(text => !known(words, text)), []); });
test('no Chinese is empty or still in English', () => { for (const place of places) for (const [english, chinese] of Object.entries(list(place).words)) assert.ok(SAME.has(english) || /[\u4e00-\u9fff]/.test(chinese), place + english); });
test('the Chinese font has every character of the title and the names of the toys', () => { const has = read('tools/font.txt'), {words} = list(''); for (const name of ['Desk Toys', ...[...read('index.html').matchAll(/class="name">([^<]+)/g)].map(m => m[1]), 'Options']) for (const letter of words[name]) assert.ok(has.includes(letter), name + ' ' + letter); });
