// Gives every toy's files an address that changes when the files do, so a phone can never mix old and new ones.
// Run `npm run stamp` before pushing. `npm test` fails if it was forgotten.
//
// In each toy's index.html it writes the version after every stylesheet and script, the list of scripts to fetch early,
// and an import map, which makes imports between the scripts use the same version. The desk page gets versions too, and the number from package.json in Options, and sw.js gets the list of
// everything to keep for playing without a connection.
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
export const toys = () => readdirSync(root).filter(name => existsSync(new URL(`${name}/js/main.js`, root)));
const list = (toy, folder) => readdirSync(new URL(`${toy}/${folder}/`, root), {recursive: true, withFileTypes: true}).filter(f => f.isFile())
  .map(f => `${folder}/` + (f.parentPath.split(`/${toy}/${folder}`)[1] + '/' + f.name).replace(/^\/+/, '')).sort();

export function stamped(toy) {
  const read = path => readFileSync(new URL(`${toy}/${path}`, root)), files = ['js', 'css', 'shaders'].flatMap(folder => list(toy, folder));
  const hash = createHash('sha256'); for (const file of files) hash.update(file).update(read(file));
  const v = '?v=' + hash.digest('hex').slice(0, 8), scripts = files.filter(file => file.startsWith('js/') && !/js\/(main|watch|turn|words|words-zh|sound\/voice)\.js/.test(file));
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

const short = data => createHash('sha256').update(data).digest('hex').slice(0, 8);

export function deskStamped() {                 // the desk itself: a version for each of its styles, scripts and pictures
  const inside = readdirSync(new URL('js/', root), {recursive: true}).map(file => 'js/' + file.replaceAll('\\', '/')).filter(file => file.endsWith('.js')).sort().filter(file => !/^js\/(turn|words|words-zh|picked|apps)\.js$/.test(file)), address = file => `./${file}?v=${short(readFileSync(new URL(file, root)))}`;
  const block = ['<!-- Written by tools/stamp.js. Do not edit by hand. -->', '<script type="importmap">{"imports": {', inside.map(file => `  "./${file}": "${address(file)}"`).join(',\n'), '}}</script>', `<script type="module" src="${address('js/main.js').slice(2)}"></script>`, '<!-- end of stamp -->'].join('\n').replace(/^/gm, '  ');
  const {version} = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'));
  return readFileSync(new URL('index.html', root), 'utf8').replace(/(<p id="version">)[^<]*/, (_, start) => start + 'Version ' + version).replace(/  <!-- Written by tools\/stamp\.js[^]*<!-- end of stamp -->/, () => block).replace(/((?:href|src)="((?:css|js|images)\/[\w/-]+\.\w+))(?:\?v=\w+)?"/g, (_, start, path) => `${start}?v=${short(readFileSync(new URL(path, root)))}"`);
}

// Everything a browser needs, without tests, notes and tools. The Android app carries the same files.
export function siteFiles() {
  const base = fileURLToPath(root), inside = folder => readdirSync(new URL(folder + '/', root), {recursive: true, withFileTypes: true}).filter(f => f.isFile()).map(f => relative(base, join(f.parentPath, f.name)).replaceAll('\\', '/'));
  return ['index.html', 'manifest.webmanifest', ...['css', 'fonts', 'images', 'js', ...toys()].flatMap(inside)].filter(path => !/\/(tests|tools)\/|\.md$|\/\./.test(path)).sort();
}
export function workerStamped(pages) {          // pages: what stamping has made of the pages, which may not be saved yet
  const print = path => short(pages[path] ?? readFileSync(new URL(path, root)));
  const versions = Object.fromEntries(toys().map(toy => [toy, pages[toy + '/index.html'].match(/js\/main\.js\?v=(\w+)/)[1]]));
  const block = `// files\nconst VERSIONS = ${JSON.stringify(versions, null, 2)};\nconst FILES = ${JSON.stringify(Object.fromEntries(siteFiles().map(path => [path, print(path)])), null, 2)};\n// end of files`;
  return readFileSync(new URL('sw.js', root), 'utf8').replace(/\/\/ files\n[^]*\/\/ end of files/, () => block);
}
export function everything() {                  // {path: what it should hold}
  const pages = Object.fromEntries(toys().map(toy => [toy + '/index.html', stamped(toy)])); pages['index.html'] = deskStamped();
  return {...pages, 'sw.js': workerStamped(pages)};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [path, text] of Object.entries(everything())) { writeFileSync(new URL(path, root), text); console.log('stamped', path); }
