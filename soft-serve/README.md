# Fidget Block

A chunky block with something to fidget with on each side. Swipe beside whatever is on the front, or anywhere off the block, to turn it. With a mouse, use the round arrows. The arrow keys work too.

| Side | What is there |
| --- | --- |
| Click | A rocker, a button that springs back and one that stays down |
| Pop | Nine bubbles. Pop them all and they come back in a wave |
| Spin | A spinner to flick or tap |
| Turn | A dial with magnetic notches. The ball in the middle rolls any way and clicks when it is pressed |
| Gears | Three gears in a row. Turn any one and they all go, clicking at every tooth |
| Slide | Two sliders that cling to each stop and jump to the next. The second has twice as many |

```
index.html          the page and its menus
css/                loader, base, icons, controls, menus, messages
js/
  main.js           starts everything and runs the loop
  frame.js          where the block is seen from
  looks.js          the colours
  state.js  config.js  device.js  storage.js  watch.js
  sim/              block.js turns it, and there is one file for each side
  render/           parts.js says what is on each side, meshes.js makes the shapes, renderer.js draws them
  sound/            the clicks and snaps
  input/            touch, and the buzz
  ui/               menus, settings, messages, hint
shaders/
images/icons/
tests/
```

## How the magnets work

Notches and stops share one line, `cling` in `sim/ease.js`: near a stop things hold on, and half way to the next they jump across. The gears use it too, for each tooth.

## The gears

`sim/gears.js` keeps one number, how many teeth have gone past, and works out how each gear stands from that, so they can never slip. They are a chain, because three gears that all touch each other lock. To add one, put it beside the last with `beside`, and keep `TOOTH` the same.

## Several people

Several fingers can play on the same side at once. Every function in `sim/` that deals with a finger is told which one it is. While anyone is playing, the block does not turn.

## Light

With Tilt light on, `js/input/light.js` keeps the window where it is in the room while the phone moves, so highlights and shadows swing round. It drifts slowly back.

## Changing a side

Each file in `sim/` has the same four functions: `press` (true if something was there), `move`, `release` and `step`. Places on a side run from -1 to 1. Give it a drawing in `render/parts.js` and list it in `SIDES` in `sim/block.js`.

`js/input/feel.js` holds the buzz for each thing. A page can only turn the motor on and off, so each has a rhythm of its own. The buzz needs a phone and browser that let a page vibrate. iPhones do not.
