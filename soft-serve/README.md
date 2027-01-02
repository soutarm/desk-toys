# Soft Serve

A toy ice cream machine. Hold a lever to pour its colour, and two or three together for a twist. The cone turns on its stand, so the swirl winds itself. Pull a lever further down to pour faster.

Empty cones wait on the left of the belt. Swipe to the right and the one you have made moves along while an empty one takes its place. Swipe to the left to bring the last one back and add to it. The last three are remembered, also between visits. With a keyboard, 1, 2 and 3 are the levers and the left and right arrows move the belt.

```
index.html          the page and its menus
css/                loader, base, icons, controls, menus, messages
js/
  main.js           starts everything and runs the loop
  frame.js          where the machine is seen from
  looks.js          the colours of the machine, and of what it pours
  keep.js           remembers the cones between visits
  state.js  config.js  device.js  storage.js  watch.js
  sim/              levers.js, pour.js (the nozzle and what is falling), swirl.js (what has landed), belt.js, and machine.js, which runs them
  render/           parts.js says what the machine is made of, meshes.js makes the shapes, cream.js the ice cream, renderer.js draws them
  sound/  input/  ui/
shaders/
images/
tests/
```

## How the swirl is made

`sim/swirl.js` lays down a rope, a ring of corners at a time. It fills the top of the cone, then winds upwards and inwards. What comes out of the nozzle takes a moment to land, so when a lever is let go there is still a little to come, and that last piece is drawn in to a point. Each corner keeps how much of each of the three colours it is, which makes the stripes.

Only new rings are sent to be drawn. A cone is kept as nine numbers for each ring, and built again from those.

## Changing it

`WIDE`, `TALL` and `THICK` in `sim/swirl.js` set the shape. If it gets taller, `NOZZLE` in `sim/pour.js` has to go up with it, and the tests say so. New colours go in `looks.js`.
