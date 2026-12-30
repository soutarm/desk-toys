# Newton's Cradle

A row of metal balls on strings. Pull some back, let go, and the same number fly out at the other end.

Drag a ball to pull it, and the ones beyond it come too. Several fingers can pull at once. Drag anywhere else to look round the cradle. The left and right arrow keys pull back the ball at that end until they are let go. Tilt the phone and all the balls hang over to one side, while the light from the window swings round them.

Auto starts the cradle and keeps it going. With auto off, it dies away as a real one does: the clicks fade, and the balls end up swaying together.

```
index.html          the page and its menus
css/                loader, base, icons, controls, menus, messages
js/
  main.js           starts everything and runs the loop
  state.js          everything that changes and is used in more than one place
  frame.js          the size of the cradle, and where it is seen from
  finishes.js       the metals
  level.js          how much work goes into the picture
  config.js  device.js  storage.js  watch.js
  sim/cradle.js     the swinging and the knocks
  render/           drawing, with WebGL 2
  sound/            the clicks
  input/            tilt and touch
  ui/               menus, settings, messages, hint
shaders/            cradle.frag draws the whole picture
images/icons/
tests/
```

## How it works

Each ball is an angle and a speed. When two meet they swap speeds, which runs along the row and out at the far end. `sim/cradle.js` works that out 960 times a second, so knocks happen one after another as they do in steel.

`shaders/cradle.frag` follows light back from each pixel, bouncing off the metal up to five times, so the balls reflect each other, the frame, the desk and the window. Quality, in Settings, chooses how much of that is done: `js/render/quality.js` has the three levels. Until someone chooses, `js/level.js` starts on Fast and moves up if the computer has time to spare. A device that still cannot keep up gets fewer pixels. When nothing moves, nothing is drawn.

## Adding a metal

Add it to the end of the list in `js/finishes.js`. Settings picks it up from there.

For people who ask for less motion, the balls hang still until they are touched.

## Buzz

`js/input/feel.js` gives a tick for each knock, on phones that allow it. On auto it fades out once nobody is touching.
