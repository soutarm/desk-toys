# Soft Serve

A toy ice cream machine to make a mess with. Hold a lever to pour its colour, two or three together for a twist, or tap one and it stays open. Push the falling ice cream aside, and smear or drag what has landed. Push the belt along for a fresh cone. Everything that has been made stays on it, and the brush cleans it all up.

With a keyboard, 1, 2 and 3 are the levers and the left and right arrows move the belt.

```
index.html          the page and its menus
css/                loader, base, icons, controls, menus, messages
js/
  main.js           starts everything and runs the loop
  frame.js          where the machine is seen from
  looks.js          the colours of the machine, and of what it pours
  keep.js           remembers the ice cream between visits
  state.js  config.js  device.js  storage.js  watch.js
  sim/              cream.js (the ice cream), pour.js (the nozzle), levers.js, belt.js, place.js (what is solid), and machine.js, which runs them
  render/           parts.js says what the machine is made of, meshes.js makes the shapes, cream.js the ice cream, renderer.js draws them
  sound/  input/  ui/
shaders/            flat cartoon colours with one step into shade
images/
tests/
```

## The ice cream

It is a rope of beads. Each holds on to the one before, falls slowly, is kept apart from the others, and sticks where it lands. Nothing about the swirl is drawn by hand: the nozzle goes round in a circle that gets smaller as the pile grows, and the rope does the rest. So a finger in the way, a moving belt or too much of it makes a mess by itself.

Where a finger gets at it, or where it slips off the cone, the rope breaks. Those beads are then loose: soft lumps that cling to each other and mix their colours when stirred. `js/render/lumps.js` draws them as balls, each bent and coloured to meet the ones around it, so that a heap looks like one soft mass. After any disturbance, whatever rests on nothing starts to fall again.

A bead that has come to rest costs nothing until a finger touches it or the rope pulls at it. There can be `MOST` of them, about 25 big cones. After that the oldest go.

Places are kept along the belt, so that whatever lies on it moves with it. What has fallen on the desk stays there.
