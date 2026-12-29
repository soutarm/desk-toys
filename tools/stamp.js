// Gives every toy's files an address that changes when the files do, so a phone can never mix old and new ones.
// Run `npm run stamp` before pushing. `npm test` fails if it was forgotten.
//
// In each toy's index.html it writes the version after every stylesheet and script, the list of scripts to fetch early,
// and an import map, which makes imports between the scripts use the same version.
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
export const toys = () => readdirSync(root).filter(name => existsSync(new URL(`${name}/js/main.js`, root)));
const list = (toy, folder) => readdirSync(new URL(`${toy}/${folder}/`, root), {recursive: true, withFileTypes: true}).filter(f => f.isFile())
  .map(f => `${folder}/` + (f.parentPath.split(`/${toy}/${folder}`)[1] + '/' + f.name).replace(/^\/+/, '')).sort();

export function stamped(toy) {
  const read = path => readFileSync(new URL(`${toy}/${path}`, root)), files = ['js', 'css', 'shaders'].flatMap(folder => list(toy, folder));
  const hash = createHash('sha256'); for (const file of files) hash.update(file).update(read(file));
  const v = '?v=' + hash.digest('hex').slice(0, 8), scripts = files.filter(file => file.startsWith('js/') && !/js\/(main|watch|sound\/voice)\.js/.test(file));
  const block = [
    '<!-- Written by tools/stamp.js. Do not edit by hand. -->',
    '<script type="importmap">{"imports": {', scripts.map(file => `  "./${file}": "./${file}${v}"`).join(',\n'), '}}</script>',
    ...scripts.map(file => `<link rel="modulepreload" href="${file}${v}">`),
    ...files.filter(file => file.startsWith('shaders/')).map(file => `<link rel="preload" href="${file}${v}" as="fetch" crossorigin>`),
    `<script type="module" src="js/main.js${v}"></script>`,
    '<!-- end of stamp -->'
  ].join('\n').replace(/^/gm, '  ');
  return read('index.html').toString()
    .replace(/  <!-- Written by tools\/stamp\.js[^]*<!-- end of stamp -->/, () => block)
    .replace(/((?:href|src)="(?:css|js)\/[\w/-]+\.(?:css|js))(?:\?v=\w+)?"/g, `$1${v}"`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const toy of toys()) { writeFileSync(new URL(`${toy}/index.html`, root), stamped(toy)); console.log('stamped', toy); }
