# Soft Serve

A toy ice cream machine to make a mess with. Hold a lever to pour its colour, two or three together for a twist, or tap one and it stays open. Push the falling ice cream aside, and smear or drag what has landed. Push the belt along for a fresh cone. Everything that has been made stays on it, and the sponge cleans it all up. Cherries come out of the bowl, and sprinkles out of the jar when it is shaken.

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
  sim/              cream.js (the ice cream), pour.js (the nozzle), levers.js, belt.js, cherries.js, sprinkles.js, toppings.js (the bowl, the jar and who holds what), place.js (what is solid), and machine.js, which runs them
  render/           parts.js says what the machine is made of, meshes.js makes the shapes, cream.js and lumps.js the ice cream, toppings.js the cherries and sprinkles, renderer.js draws them
  sound/  input/  ui/
shaders/            flat cartoon colours with one step into shade
images/
tests/
```

## The ice cream

It is a rope of beads. Each holds on to the one before, falls slowly, is kept apart from the others, and sticks where it lands. Nothing about the swirl is drawn by hand: the nozzle goes round in a circle that gets smaller as the pile grows, and the rope does the rest. Once the swirl has come to its point the nozzle stays in the middle, and what lands on top melts and runs down. So a finger in the way, a moving belt or too much of it makes a mess by itself.

Where a finger gets at it, or where it slips off the cone, the rope breaks. Those beads are then loose, and move like the wax in the lava lamp, but in smaller blobs and faster: they give way slowly when squeezed, draw together a little, and take on the pace of their neighbours, so nothing springs about. What squeezing moves a bead by may slow it down, but is never added to its speed: that would make it wobble like jelly. `NEAR`, `CLING`, `PULL`, `THICKNESS` and `SLOW` in `js/sim/cream.js` set how that feels. After any disturbance, whatever rests on nothing starts to fall again.

`js/sim/melt.js` lets ice cream that has come to rest sink very slowly, and spread where it is pressed together. What comes over the edge of the cone that way drips off. Only what is under the machine melts, and it stops by itself after a few minutes.

`js/render/lumps.js` draws them as one surface. In small pictures of its own it finds the nearest bead at each point (`near.frag`), adds up the beads around that (`drop.frag`) and makes a smooth skin of them (`melt.frag`), which `wax.frag` then puts in the scene. A browser that cannot do this shows plain balls.

A bead that has come to rest costs nothing until a finger touches it or the rope pulls at it. There can be `MOST` of them, about 25 big cones. After that the oldest go.

Places are kept along the belt, so that whatever lies on it moves with it. What has fallen on the desk stays there.

## The toppings

A cherry is a ball that the ice cream gives way to a little. It goes with the bead it lies on, sinks very slowly while things melt, and rolls off when the slope gets too steep. The ice cream goes round it in turn. A sprinkle sticks to the nearest bead, and is brought back to the surface whenever that moves, so that sprinkles float on a puddle. There can be `MANY` cherries and `ALL` sprinkles. After that the oldest go.

## Shaking

`js/input/shake.js` leaves out what holds the phone up, so that only a shake counts, and `js/sim/shake.js` passes it on: the scene sways on a spring, and whatever lies about loose hops. The swirls stay as they are. The phone's own buzz is not taken for a shake.
