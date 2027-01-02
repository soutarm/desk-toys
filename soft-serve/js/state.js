// What Settings says. Menus write here, and the renderer reads it.
export const settings = {
  look: 0, scoop: 0,              // positions in the lists in looks.js: the machine, and what it pours
  hue: 262                       // colour of the room, in degrees round the colour wheel
};
export const state = {
  view: null,                     // what frame.js made of the size of the window
  shaking: false                  // the sensors are on, and can shake the scene
};
