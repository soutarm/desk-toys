// Everything that changes while the toy runs and is needed in more than one place.
// Menus and sensors write here, the simulation swings the balls, and the renderer draws them.

// What Settings says
export const settings = {
  finish: 0,                      // position in the list in finishes.js
  hue: 178,                       // colour of the room, in degrees round the colour wheel
  count: 5,                       // balls
  pace: 1,                        // how fast time runs
  quality: null                   // position in the list in render/quality.js, or null to let level.js find what suits the computer
};

export const state = {
  tilting: false,                 // leaned by the sensors
  auto: true,                     // keeps swinging, and starts by itself
  turn: .5,                       // how far round the cradle we are looking from, in radians
  view: null                      // what frame.js made of that and the size of the window
};
