# Blue Ocean

A tank of blue liquid that moves with your phone. It rocks by itself when tilt is off, and you can stir it with a finger.

```
index.html          the page and its menus
css/                base, icons, controls, menus, messages
js/
  main.js           starts everything and runs the loop
  state.js          everything that changes and is used in more than one place
  config.js  device.js  storage.js
  sim/              the liquid, bubbles and rocking
  toys/             the list of toys, and how boats, fish and the plane move
  render/           drawing, with WebGL 2. The backdrops are painted by code, to fit the screen, one file each in `scenes/`.
  sound/            what it sounds like
  input/            tilt, camera, touch and permissions
  ui/               menus, settings and its tabs, toy picker, messages, hint
shaders/            one file per effect
images/             boats, fish, planes, icons
tools/draw-toys/    redraws the toy pictures. The toy does not load it.
tests/
```

The simulation knows nothing about drawing or menus. Menus and sensors write to `state.js`, the simulation moves it along, and the renderer draws it.

## Adding a boat, fish or plane

1. Put a see-through PNG in `images/`, facing right. Boats and planes are 512 by 512, and a boat's waterline is 400 pixels down. Fish are 256 by 256.
2. Add a line at the end of the matching list in `js/toys/catalogue.js`.

To draw one in the same plastic style, add it to `tools/draw-toys/`, open that page, and select the picture to download it.

## Adding a background

Write a file in `js/render/scenes/` that paints it, and add it at the end of the list in `js/render/backdrop.js`. Keep it paler than the liquid where the liquid usually is, and remember that the liquid is the sea.

## Buzz

`js/input/feel.js` decides what is felt on phones that allow it: bumps with a fish, the plane or the glass, big waves, and a flutter as the plane passes. `js/toys/bumps.js` works out when the boat meets something.

## Sound

`js/sound/` makes the sound from what the water is doing: `listen.js` measures how fast it moves, how hard it is thrown about and how much foam there is, and `voice.js` turns that into lapping, sloshing, bubbles and fizz. The boat knocks on the glass and the plane buzzes past. Nothing is recorded.

## Phones

Motion sensors and the camera need HTTPS, and the browser asks before sharing either. Camera frames stay on the device.
