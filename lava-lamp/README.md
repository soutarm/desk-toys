# Lava Lamp

Blobs of warm wax that rise, cool, sink and melt together, over a bulb you cannot see. There are five lamps to choose from, standing on a desk at night. The light they give colours the room.

Tilt the phone and the wax drifts to the low side. Shake it and the wax breaks into droplets. Drag to push and warm the wax. With tilt off it runs by itself, and the left and right arrow keys lean it.

```
index.html          the page and its menus
css/                base, icons, controls, menus, messages
js/
  main.js           starts everything and runs the loop
  state.js          everything that changes and is used in more than one place
  lamps.js          the lamps: the outline of each bottle, base and cap
  layout.js         where the lamp stands in the window
  config.js  device.js  storage.js
  sim/              the wax, which blob each bit belongs to, and the currents around it
  render/           drawing, with WebGL 2. The metal and the room are painted by code, to fit the screen.
  sound/            what it sounds like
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

## Adding a lamp

Add it to the end of the list in `js/lamps.js`: the outline of the glass, the base and the cap, from bottom to top. The wax follows the glass, and Settings draws its picture. Anything more than that, such as fins, is painted in `js/render/metal.js`.

## Light in the wax

`shaders/lamp.frag` walks from each point of wax towards the bulb and adds up the wax in the way. Light that has come through more wax has lost more of its other colours, so thin parts glow and thick parts go deep. Thin edges let the liquid show through, and each blob sits at its own depth, with more or less liquid in front of it.

## Buzz

`js/input/feel.js` gives a soft pulse, on phones that allow it, when a blob being played with splits or joins another.

## Sound

`js/sound/` makes the sound from what the lamp is doing. The bulb hums, a little louder when it runs hot, and the Candle lamp makes no sound of its own. Each blob makes a soft, round sound as it leaves the pool or melts into another. Nothing is recorded.

## Phones

Motion sensors need HTTPS, and some browsers ask before sharing them. If the phone lies flat, the base counts as the bottom.

For people who ask for less motion, the wax stays still until it is touched, tilted or started from Settings.
