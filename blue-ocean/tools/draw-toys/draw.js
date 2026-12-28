// Paints every picture and offers it as a download
import {paintOn} from './plastic.js';
import {boats} from './boats.js';
import {planes, propeller} from './planes.js';
import {fish, drawFish} from './fish.js';
import {backdrop, backdropOn} from './backdrop.js';

const TOY = 512, UNIT = TOY / 17;       // boats and planes: 17 units across
const WATERLINE = 400;                  // how far down a boat picture its 0,0 is. js/render/renderer.js needs this too.
export const pictures = {};             // file: canvas

function picture(file, width, height, left, top, unit, draw) {
  const canvas = Object.assign(document.createElement('canvas'), {width, height}), context = canvas.getContext('2d');
  context.translate(left, top); context.scale(unit, -unit); paintOn(context, unit); draw();
  pictures[file] = canvas;
}
for (const name in boats) picture(`images/boats/${name}.png`, TOY, TOY, TOY / 2, WATERLINE, UNIT, boats[name]);
for (const name in planes) picture(`images/planes/${name}.png`, TOY, TOY, TOY / 2, TOY / 2, UNIT, planes[name]);
picture('images/planes/propeller.png', 256, 256, 128, 128, 100, propeller);
for (const name in fish) {
  const unit = fish[name].wide ? 200 : 100;       // the whale is long, so it gets a bigger picture
  picture(`images/fish/${name}.png`, fish[name].wide ? 512 : 256, 256, unit * 1.28, 128, unit, () => drawFish(fish[name]));
}
for (const name in backdrop) {
  const {draw, size, base, pixels} = backdrop[name];
  const canvas = Object.assign(document.createElement('canvas'), {width: pixels, height: pixels}), context = canvas.getContext('2d');
  context.translate(pixels / 2, pixels * base); context.scale(pixels / size, pixels / size); backdropOn(context); draw();
  pictures[`images/backdrop/${name}.png`] = canvas;
}

for (const file in pictures) {
  const link = Object.assign(document.createElement('a'), {href: pictures[file].toDataURL(), download: file.split('/').pop()});
  link.append(pictures[file], file);
  document.getElementById('pictures').append(link);
}
