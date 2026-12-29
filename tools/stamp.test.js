import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stamped, toys} from './stamp.js';

for (const toy of toys()) test(`${toy} is stamped with its newest files`, () => {
  assert.ok(readFileSync(new URL(`../${toy}/index.html`, import.meta.url), 'utf8') === stamped(toy), 'run npm run stamp');
});
