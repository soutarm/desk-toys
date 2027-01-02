# Desk Toys

Toys to play with in a browser. `index.html` is the desk they sit on.

| Toy | Folder |
| --- | --- |
| Blue Ocean | [`blue-ocean/`](blue-ocean/) |
| Lava Lamp | [`lava-lamp/`](lava-lamp/) |
| Zen Garden | [`zen-garden/`](zen-garden/) |
| Newton's Cradle | [`newtons-cradle/`](newtons-cradle/) |
| Fidget Block | [`fidget-block/`](fidget-block/) |
| Soft Serve | [`soft-serve/`](soft-serve/) |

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
4. Make its sounds in `js/sound/voice.js`, from what is happening in the toy, not from recordings. Sound stays off until someone turns it on, on the desk.
5. Copy `js/turn.js`, `css/turn.css` and `js/desk.js` from another toy, and measure against the page (`cqw`, `cqh`, `@container page`), never the window.
6. Show a loading screen from the first moment, as `css/loader.css` and `js/ui/loader.js` do in each toy. Load only what the first picture needs, and the rest afterwards.

## What the toys share

Toys never use each other's files, but some things are the same everywhere:

- **Options**, on the desk (`js/options.js`): the language, a name, sound, music, volume, buzz and auto rotate. They are kept in the browser under names that start with `desk-`, and `js/desk.js` in each toy reads them.
- **Turning.** `js/turn.js` and `css/turn.css` feel how the phone is held and turn the whole page to suit, even when the phone's own auto rotate is off. If the phone turns the page itself, they leave it to. Every copy must be the same, and `npm test` checks.
- **Music.** `js/sound/voice.js` makes up a tune as it goes along. The toys are the band: the lamp is the bass, the cradle keeps time, sand brushes along, the fidget block fills the gaps and a wave comes in now and then.

## Languages

The pages and scripts are written in English. `js/words.js` swaps everything that appears for what `js/words-zh.js` next to it says, if Chinese is chosen in Options or is the language of the phone. Every copy of `words.js` is the same, and each page has a list of its own. Write new text in English as usual and add its Chinese to the list. `npm test` names anything that is missing. Put `data-keep` on something that should stay as it is. Show things with pictures where you can, as the youngest players do not read yet.

The title and the names of the toys use ZCOOL KuaiLe, cut down to the characters in `tools/font.txt`. For a new character, add it there and make `fonts/zcool-kuaile.woff2` again from the whole font with `pyftsubset --text-file=tools/font.txt --flavor=woff2`.

## Versions

The number is in `package.json`, and `npm run stamp` writes it into Options on the desk. Put the last part up for fixes, the middle for something new such as a toy, and say what changed at the top of `CHANGELOG.md`. Then tag it, for example `v1.0.0`. The Android app counts its own versions in `android/version.txt`. The Android drawer downloads from whichever release is marked as the latest, so only the app's releases may be.

## The room

The things around the toys can be played with too (`js/room/`, `css/room.css`): the window turns day to night (an owl calls, and a light flickers on behind the name) and back again (a rooster), the books and the plant move along the shelf, a press on a book turns its part of the music off or on (`mix.js`), the mug and the pencil each do something, and the letters of the title play a scale. If someone has given their name in Options, the shelf says hello and the mug has their initial (`name.js`). Each picture is a file of its own in `images/desk/`.
