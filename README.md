# Desk Toys

Toys to play with in a browser. `index.html` is the desk they sit on.

| Toy | Folder |
| --- | --- |
| Blue Ocean | [`blue-ocean/`](blue-ocean/) |
| Lava Lamp | [`lava-lamp/`](lava-lamp/) |
| Zen Garden | [`zen-garden/`](zen-garden/) |
| Newton's Cradle | [`newtons-cradle/`](newtons-cradle/) |
| Fidget Block | [`fidget-block/`](fidget-block/) |

There is nothing to install or build. The pages need a web server, because browsers will not load modules from a file opened directly:

```
npm start        then open http://localhost:8000
npm test         needs Node 22 or later
npm run stamp    before every push
```

Phones keep files for a while after a push. `npm run stamp` gives changed files a new address, so nobody ends up with half of the old version and half of the new one, which stops a toy from starting.

## Installing and playing offline

`manifest.webmanifest` lets browsers install the site, and `sw.js` keeps a copy of every file for when there is no connection. With one, pages are always asked for fresh, so a push shows the next time a page opens. `npm run stamp` writes the list of files into `sw.js`.

The drawers on the desk (`js/apps.js`) offer the Android app, the iPhone app, which is not made yet, and the web app, which is this site, installed. The Android app is in [`android/`](android/). It shows this same site, so it stays up to date by itself.

## Adding a toy

1. Give it a folder of its own, with an `index.html` and everything else it needs. Toys do not share files, so one cannot break another.
2. Draw it as an SVG in `images/toys/` and add it to the list in the main `index.html`. `--width` is how wide it stands on the desk, where a phone screen is 390.
3. Give it a home button that links back to `../`.
4. Make its sounds in `js/sound/voice.js`, from what is happening in the toy, not from recordings. Sound stays off until someone turns it on in Settings.
5. Show a loading screen from the first moment, as `css/loader.css` and `js/ui/loader.js` do in each toy. Load only what the first picture needs, and the rest afterwards.
