// The version is the same everywhere it is written
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8'), {version} = JSON.parse(read('package.json'));
test('the version is three numbers, is in Options, and has an entry at the top of the list of changes', () => {
  assert.match(version, /^\d+\.\d+\.\d+$/); assert.ok(read('index.html').includes(`<p id="version">Version ${version}</p>`)); assert.equal(read('CHANGELOG.md').match(/^## (\S+)/m)[1], version);
});
