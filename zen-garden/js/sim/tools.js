// The tools, and what each one does to the sand. Lengths are in units.
//   teeth, spacing     how many, and how far apart. One tooth: a point.
//   groove             see plough() in carve.js
//   comb               how much a rake breaks down what is already there, just ahead of its teeth. See level() in carve.js.
//   clear              how near the middle of the tool can come to a rock
//   turn               how far it travels while turning to face the way it is going. 0: it does not turn.
//   lean               the way a tool that does not turn is held, in radians
//   grip, shaft        how far up the handle a finger holds it, and how long the handle is. None: held by its middle.
//   apart              how far apart the garden lays its lines when it uses this tool

const rake = (id, name, teeth, spacing, depth, rough, shaft) => ({
  id, name, teeth, spacing, width: teeth * spacing, clear: 1.6, turn: teeth * spacing * .3, grip: shaft * .6, shaft, apart: teeth * spacing,
  groove: {radius: spacing * .47, depth, reach: spacing * .62, ahead: .2, rough},
  comb: {width: teeth * spacing, thickness: 2, strength: .5}
});

export const TOOLS = [
  rake('wide-rake', 'Wide rake', 7, 3.2, .62, .75, 36),
  rake('fine-rake', 'Fine rake', 9, 1.75, .36, .6, 30),
  {id: 'stick', name: 'Stick', lean: .9, teeth: 1, spacing: 0, width: 2.6, clear: 1, turn: 0, grip: 17, shaft: 35, apart: 6, groove: {radius: 1.35, depth: 1.05, reach: 2.7, ahead: 1.5, rough: 1}},
  {id: 'board', name: 'Smoothing board', teeth: 0, spacing: 0, width: 20, clear: 1.6, turn: 5, apart: 19, board: {width: 20, thickness: 2.4}},
  {id: 'ball', name: 'Ball', teeth: 1, spacing: 0, width: 9, clear: 4.6, turn: 0, apart: 11.5, size: 4.6, groove: {radius: 3.2, depth: .92, reach: 5.4, ahead: .4, rough: .25}}
];
export const toolCalled = id => TOOLS.findIndex(tool => tool.id === id);
