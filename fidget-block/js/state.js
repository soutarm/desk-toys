// What Settings says. Menus write here, and the renderer reads it.
export const settings = {
  look: 0,                        // position in the list in looks.js
  hue: 178,                       // colour of the room, in degrees round the colour wheel
  buzz: true                      // the phone buzzes with each click, where it can
};
export const state = {
  view: null,                     // what frame.js made of the size of the window
  tilting: false                  // the sensors are moving the light
};
