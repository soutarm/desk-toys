import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {everything, siteFiles} from './stamp.js';

const root = new URL('../', import.meta.url), read = path => readFileSync(new URL(path, root), 'utf8');
for (const [path, text] of Object.entries(everything())) test(`${path} is stamped with the newest files`, () => assert.ok(read(path) === text, 'run npm run stamp'));
test('the offline copy has every file the pages name', () => {
  const kept = new Set(siteFiles());
  for (const page of siteFiles().filter(path => path.endsWith('index.html'))) for (const [, path] of read(page).matchAll(/(?:src|href)="([^"?#:]+\.\w+)[^"]*"/g)) assert.ok(kept.has(page.replace('index.html', '') + path), page + ': ' + path);
  for (const {src} of JSON.parse(read('manifest.webmanifest')).icons) assert.ok(kept.has(src), src);
  assert.ok(![...kept].some(path => /test|tools\/|README|android\//.test(path)));
});
test('the Android app says the same number everywhere', () => assert.ok(existsSync(new URL('android/version.txt', root)) && /^\d+\s*$/.test(read('android/version.txt'))));
