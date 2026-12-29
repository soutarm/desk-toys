// Where the lamp stands in a window of any shape. Sizes are in CSS pixels, down from the top.
import {bottle} from './lamps.js';

export function layOut(w, h, lamp) {
  const wide = w > h;
  const stands = h * (wide ? .965 : .95);                      // the foot of the lamp
  const scale = Math.min((stands - h * (wide ? .02 : .04)) / lamp.tall, w * .95 / lamp.wide);
  const {width, height} = bottle(lamp), low = lamp.glass[0][0];
  return {
    wide, stands, scale, middle: w / 2,
    desk: stands - Math.min(h * .1, 11 * scale),            // the back edge of the desk
    glass: {left: w / 2 - width / 2 * scale, top: stands - (low + height) * scale, width: width * scale, height: height * scale}
  };
}
