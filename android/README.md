# The Android app

A frame around the website, in one file: `MainActivity.java`. It uses nothing but what Android comes with.

- **The toys update themselves.** The app loads them from https://desktoys.mrated.dev, so a push to the site is a push to the app. The site's `sw.js` keeps a copy for playing without a connection, and the app carries one for a first start without one.
- **The app itself** only needs a new version when something in this folder changes. Then add one to `version.txt` and push. GitHub builds it and puts it on the Releases page, and people with the old one see "Update the app" on the desk.
- **What it adds:** the whole screen, sound without a tap first, and vibration of different strengths in the Fidget Block.

## Setting up, once

GitHub needs a key to sign the app with. On your own computer, from the main folder: `sh android/make-key.sh`. Keep the folder it makes. Without that key, nobody can update the app they already have.

## Building it yourself

Run `node tools/bundle.js`, then open this folder in Android Studio.
