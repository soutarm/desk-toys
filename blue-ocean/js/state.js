// Everything that changes while the toy runs and is needed in more than one place.
// Menus and sensors write here, the simulation moves it along, and the renderer draws it.

// What the sliders say
export const settings = {
  fill: 0.5,            // how full the tank is, 0 to 1
  flip: 0.95,           // how lively the liquid is: thick liquid loses its movement sooner
  froth: 1,
  pace: 1,              // rocking speed
  depth: 1,             // how far it rocks, as a share of what suits the tank
  tint: 0,              // hue shift away from the original blue, in turns
  quality: 1,           // cells per unit of tank area
  qualityChanged: 0     // when, so the change can wait until the slider rests
};

export const state = {
  tilting: false,                 // moved by the sensors
  rocking: true,                  // rocks by itself while tilt is off
  gravity: {x: 0, y: -620},
  calm: 0,                        // rises when held steady, and settles the liquid
  roll: 0,                        // which way is up as the toys feel it, 0 = top of the screen

  // sx, sy: speed. onBoat: the press landed on the boat and is dragging it
  fingers: [],                    // everyone's fingers on the water: {id, x, y, sx, sy, onBoat}. sx, sy: speed

  boat: null, boatKind: 2,        // kinds are positions in the lists in toys/catalogue.js
  fish: [], fishKinds: [3],
  // sway, push: how far a knock has moved it, and how fast
  plane: {wanted: true, kind: 0, flying: false, wait: 3, trip: 0, x: 0, y: 0, time: 0, size: 10, text: '', sway: 0, push: 0},

  backdrop: 0,                    // which of the scenes in render/backdrop.js
  camera: {video: null, live: false, mirrored: false, crop: 1}
};
