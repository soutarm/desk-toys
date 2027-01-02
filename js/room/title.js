// The letters of the name play a scale, one note each. Several fingers can play at once, and slide from letter to letter.
import {listening, tell} from '../sound/speaker.js';
import {happen} from './touch.js';

const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];       // semitones above the first
const title = document.querySelector('h1'), letters = [...title.querySelectorAll('.word span')], fingers = new Map();       // which letter each finger is on
const show = () => { const pressed = new Set(fingers.values()); for (const letter of letters) letter.classList.toggle('down', pressed.has(letter)); };

// They drop in as soon as their font is here, the lower word first, so that none falls through another. Without it they would be thin at first, and then suddenly fat.
letters.forEach((letter, i) => letter.style.setProperty('--nth', (i + 4) % 8));
Promise.race([document.fonts.load('1em "Lilita One"'), new Promise(done => setTimeout(done, 2500))]).catch(() => { }).then(() => title.classList.add('here'));

function touch(e) {
  const under = letters.find(letter => letter === document.elementFromPoint(e.clientX, e.clientY)) || null; if (fingers.get(e.pointerId) === under) return;
  fingers.set(e.pointerId, under); show(); if (under) happen('letter', .1, {note: SCALE[letters.indexOf(under)]});
}
title.onpointerdown = e => { if (e.button) return; title.setPointerCapture(e.pointerId); touch(e); };
title.onpointermove = e => { if (fingers.has(e.pointerId)) touch(e); };
title.onpointerup = title.onpointercancel = e => { fingers.delete(e.pointerId); show(); };

// Every button on the desk plays the first of them, an octave up
addEventListener('click', e => { if (e.target.closest('button:not(.plaything)') && listening()) tell({play: 'letter', note: SCALE[0] + 12}); });
