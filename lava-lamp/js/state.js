// Everything that changes while the toy runs and is needed in more than one place.
// Menus and sensors write here, the simulation moves the wax, and the renderer draws it.

// What the sliders say
export const settings = {
  lamp: 0,                        // position in the list in lamps.js
  waxHue: 20, lightHue: 288,      // degrees round the colour wheel. The light colours the liquid and the room.
  amount: 0.24,                   // how much of the glass is wax, 0 to 1
  heat: 1,                        // how hot the bulb runs, which sets the speed
  size: 1.5                       // size of the blobs
};

export const state = {
  tilting: false,                 // moved by the sensors
  flowing: true,                  // the lamp is switched on. Off holds the wax still until it is touched or tilted.
  gravity: {x: 0, y: -1},         // which way is down, in g, x right and y up the screen
  fingers: Array.from({length: 4}, () => ({id: null, on: false, x: 0, y: 0, sx: 0, sy: 0, glow: 0}))       // everyone's fingers on the glass. sx, sy: speed. glow: fades the light under it in and out
};
