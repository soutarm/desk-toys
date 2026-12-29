// Copies the site into the Android app, for playing before there has ever been a connection. The build runs this.
import {cpSync, rmSync} from 'node:fs';
import {siteFiles} from './stamp.js';

const root = new URL('../', import.meta.url), to = new URL('android/app/src/main/assets/site/', root), files = siteFiles();
rmSync(to, {recursive: true, force: true});
for (const path of files) cpSync(new URL(path, root), new URL(path, to));
console.log(files.length, 'files copied into the app');
