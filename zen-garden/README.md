# Zen Garden

A Japanese sand garden seen from straight above. The sand fills the screen, with a few small rocks half sunk in it.

Drag to draw in the sand with one of five tools: a wide rake, a fine rake, a stick, a smoothing board and a ball. The rakes and the stick are held by the handle, so the head is never under the finger. Drag a rock to move it. Left alone, the garden slowly rakes itself, rests, smooths the sand and begins another pattern, always with the tool that is chosen. Touch it to take over, and it carries on after eight quiet seconds.

```
index.html          the loader, the page and its menus
css/                loader (comes first, and holds the colours), base, icons, controls, menus, messages
js/
  main.js           starts everything and runs the loop
  state.js          what the menus and fingers change
  config.js  device.js  storage.js
  sim/              the sand, what digs into it, the tools, the rocks, and the breeze that smooths it
  auto/             the patterns the garden draws, and the gardener that follows them
  render/           drawing, with WebGL 2. The tools are painted by code, to fit the screen.
  sound/            what it sounds like
  input/            touch
  ui/               loader, menus, tools, settings, messages, hint
shaders/            one file per thing drawn, and shared noise
images/icons/
tests/
```

The simulation knows nothing about drawing or menus. Lengths are in units: a phone screen is 100 units wide.

## How the sand works

The sand is a grid of heights, four cells to a unit, so about 350,000 cells on a phone and never more than about 520,000. A tooth digs a groove, and what it digs out is laid beside it and a little ahead, so no sand is made or lost. Wherever sand has moved, slopes that are too steep slip until they stand. Only the parts that are moving are worked on.

A rake also combs out most of what was there, just ahead of its teeth, which is why new strokes cut cleanly across old ones. It turns to follow the stroke, and each tooth lifts by itself where it meets a rock.

The numbers worth changing are in `sim/tools.js`, and at the top of `sim/sand.js`.

## How it is drawn

The finished sand is kept as a picture, and only the part round the tool is drawn again each frame. A still garden is not drawn at all. The outline and height of a rock are worked out in both `sim/rocks.js` and `shaders/rock.frag`, so change them together.

## Turning the phone

The sand turns with the phone, as it would in a tray. On a phone the garden is always the size of the whole screen, with the browser's bars covering part of it, so going full screen only shows more of it. In a window that is made bigger, the new part is smooth, and auto begins a new pattern.

## Loading

`css/loader.css` is the only stylesheet the page waits for. Every script is listed in `index.html` so that they all load at once: add new ones there too, and the tests will say if one is missing.

For people who ask for less motion, the garden does not rake itself until it is asked to.

## Several people

Each finger gets a tool of its own, up to four, all of the kind chosen in Tools (`hands` in `js/sim/hand.js`). Someone can move a rock while others rake.

## Shaking it

A firm shake makes the sand fall flat. `js/input/shake.js` tells a shake from a tilt or a bump.

## Light

Light from, in Settings, says where the light is. With Tilt light on, `js/input/light.js` keeps it there in the room while the phone moves, so ridges and shadows swing round, and it drifts slowly back. All the sand has to be lit again each time, so a slower phone gets fewer pixels until the light stops.

## Buzz

`js/input/feel.js` gives a short buzz, on phones that allow it, when a tool or a rock is lifted or set down. The Android app adds the grain of the sand under a moving tool, which a browser cannot make faint enough.

## Sound

`js/sound/` makes the sound from what the tool is doing. Sand is a soft, even hiss with fine grains sprinkled on top, made like the froth in Blue Ocean, and each tool has its own pitch in `voice.js`. Rocks land with a thud, and the breeze can be heard as it smooths the sand. Nothing is recorded.
