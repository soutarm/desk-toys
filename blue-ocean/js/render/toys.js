// Draws the boat, fish and plane. Each is a picture on a bendable strip.
import {BOAT_SCALE} from '../config.js';
import {state} from '../state.js';
import {W, H} from '../sim/fluid.js';
import {BOATS, FISH, PLANES, PROPELLER} from '../toys/catalogue.js';
import {getImage} from './images.js';
import {gl, pictureTexture} from './webgl.js';
import {BANNER_SHAPE, paintBanner} from './banner.js';

export const TOY_IMAGES = [...BOATS, ...FISH, ...PLANES].map(toy => toy.image).concat(PROPELLER);

const HALF = 8.5;                                   // boat and plane pictures are 17 units across
const WATERLINE = (400 - 256) / 512 * 17;           // a boat's 0,0 sits this far below the middle of its picture, in units
const FISH_WIDTH = 1.28;                            // half a fish picture, against half the length of the fish
const CLOTH = .36;                                  // half the banner's height, against half the plane's length
const WHOLE = [0, 0, 1, 1];

let textures, cloth, clothFrom, painted;
export function initToys() {                        // also after the graphics chip has been reset
  textures = new Map(TOY_IMAGES.map(path => [path, pictureTexture(getImage(path))])); cloth = undefined; painted = null;
}

export const anyToys = () => !!(state.boat || state.fish.length || state.plane.flying);

export function drawToys({program, at}) {
  const {boat, boatKind, fish, plane, roll} = state;
  gl.useProgram(program); gl.uniform1i(at.t, 0); gl.uniform2f(at.size, W, H); gl.activeTexture(gl.TEXTURE0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // half: half width and half height. lift: middle of the picture above x, y. wag, beat: how much it swims. part: of the picture.
  const put = (texture, x, y, angle, half, {lift = 0, wag = 0, beat = 0, part = WHOLE, flap = 0} = {}) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform4f(at.at, x, y, Math.cos(angle), Math.sin(angle)); gl.uniform3f(at.half_, half[0], half[1], lift);
    gl.uniform2f(at.wag, wag, beat); gl.uniform4f(at.uvr, ...part); gl.uniform1f(at.flap, flap);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 50);
  };

  if (plane.flying) {
    const z = plane.size, nose = Math.cos(plane.time * 1.1) * .07, {image, propeller} = PLANES[plane.kind];
    if (painted !== plane.text) { const b = paintBanner(plane.text); cloth = pictureTexture(b.canvas, cloth); clothFrom = b.from; painted = plane.text; }
    const half = (1 - clothFrom) * BANNER_SHAPE * CLOTH * z;
    put(cloth, plane.x - z * .9 - half, plane.y + z * .1, 0, [half, z * CLOTH], {beat: plane.time * 5, part: [clothFrom, 0, 1 - clothFrom, 1], flap: 1});
    put(textures.get(image), plane.x, plane.y, nose, [z, z]);
    if (propeller) for (const turn of [0, 1.6]) {
      const [a, b, blade] = propeller.map(v => v / HALF * z), c = Math.cos(nose), s = Math.sin(nose);
      put(textures.get(PROPELLER), plane.x + a * c - b * s, plane.y + a * s + b * c, nose, [blade, blade * Math.cos(plane.time * 31 + turn)]);
    }
  }
  for (const f of [...fish].sort((a, b) => b.len - a.len)) {          // big ones behind
    const {image} = FISH[f.kind], {width, height} = getImage(image), long = f.len * FISH_WIDTH;
    const side = Math.abs(f.face) < .35 ? .35 * (Math.sign(f.face) || 1) : f.face;       // never quite edge on while turning
    put(textures.get(image), f.x, f.y, roll + f.pitch * Math.sign(side), [long * side, long * height / width], {wag: 1, beat: f.beat});
  }
  if (boat) put(textures.get(BOATS[boatKind].image), boat.x, boat.y, boat.a, [HALF * BOAT_SCALE, HALF * BOAT_SCALE], {lift: WATERLINE * BOAT_SCALE});
  gl.disable(gl.BLEND);
}
