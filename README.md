# Desk toys

Toys to play with in a browser. `index.html` is the desk they sit on.

| Toy | Folder |
| --- | --- |
| Blue ocean | [`blue-ocean/`](blue-ocean/) |
| Lava lamp | [`lava-lamp/`](lava-lamp/) |

There is nothing to install or build. The pages need a web server, because browsers will not load modules from a file opened directly:

```
npm start        then open http://localhost:8000
npm test         needs Node 22 or later
```

## Adding a toy

1. Give it a folder of its own, with an `index.html` and everything else it needs. Toys do not share files, so one cannot break another.
2. Draw it as an SVG in `images/toys/` and add it to the list in the main `index.html`. `--width` is how wide it stands on the desk, where a phone screen is 390.
3. Give it a home button that links back to `../`.
