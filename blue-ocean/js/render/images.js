// Loads the pictures, each one once. Paths are the ones in the toy catalogue, from the folder index.html is in.
const loaded = new Map(), asked = new Map();

export function loadImages(paths) {
  return Promise.all(paths.map(path => {
    if (!asked.has(path)) asked.set(path, loadImage(path));
    return asked.get(path);
  }));
}
function loadImage(path) {
  return new Promise((done, fail) => {
    const image = new Image(); image.crossOrigin = 'anonymous';
    image.onload = () => { loaded.set(path, image); done(); };
    image.onerror = () => { asked.delete(path); fail(Error('Could not load ' + path)); };
    image.src = new URL('../../' + path, import.meta.url);
  });
}
export const getImage = path => loaded.get(path);
