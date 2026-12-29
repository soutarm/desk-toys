// Everything that changes while the toy runs and is needed in more than one place, apart from the sand itself.
// Menus and fingers write here.

// What the sheets say
export const settings = {
  tool: 0,                        // position in TOOLS
  sand: 1,                        // position in SANDS
  light: 315,                     // where the light comes from, in degrees clockwise from the top of the screen
  speed: 1                        // how fast the garden rakes itself
};

export const state = {
  tilting: false,                 // the sensors are moving the light
  auto: true,                     // the garden rakes itself when nobody is touching it
  drawn: false,                   // someone has drawn in this sand by hand, so it is not to be raked afresh without asking
  busy: false,                    // a finger is on the sand or a rock
  quiet: 0,                       // seconds until auto carries on
  scale: 4                        // CSS pixels to a unit
};
