# Lava lamp

Blobs of warm wax that rise, cool, sink and melt together, over a bulb you cannot see. The glass fills the screen, with a strip of the metal cap along the top and the base along the bottom, so it suits a phone held either way.

Tilt the phone and the wax drifts to the low side. Shake it and the wax breaks into droplets. Drag to push and warm the wax. With tilt off it runs by itself, and the left and right arrow keys lean it.

```
index.html          the page and its menus
css/                base, icons, controls, menus, messages
js/
  main.js           starts everything and runs the loop
  state.js          everything that changes and is used in more than one place
  shape.js          how much of the window is cap, glass and base
  config.js  device.js  storage.js
  sim/              the wax, which blob each bit belongs to, and the currents around it
  render/           drawing, with WebGL 2. The metal is painted by code, to fit the screen.
  input/            tilt, shakes and touch
  ui/               menus, settings, messages, hint
shaders/            one file per effect
images/icons/
tests/
```

The simulation knows nothing about drawing or menus. Menus and sensors write to `state.js`, the simulation moves the wax, and the renderer draws it.

## How the wax works

The wax is several hundred soft bits. They push apart when squeezed and cling together, which rounds the blobs and pinches off necks. Hot wax floats and cool wax sinks.

Left at that, all the wax ends up in one lump. So `sim/blobs.js` picks one patch of the pool at a time for the bulb to warm, and makes it a blob of its own that clings only loosely to the rest. Once it has been to the top, cooled and come back down, it melts into the pool again.

The numbers worth changing are at the top of `sim/wax.js` and `sim/blobs.js`.

## Phones

Motion sensors need HTTPS, and some browsers ask before sharing them. If the phone lies flat, the base counts as the bottom.

For people who ask for less motion, the wax stays still until it is touched, tilted or started from Settings.
