// The letters of the name play a scale, one note each. Several fingers can play at once, and slide from letter to letter.
import {listening, tell} from '../sound/speaker.js';
import {happen} from './touch.js';

const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];       // semitones above the first
const title = document.querySelector('h1'), letters = [...title.querySelectorAll('.word span')], fingers = new Map();       // which letter each finger is on
const show = () => { const pressed = new Set(fingers.values()); for (const letter of letters) letter.classList.toggle('down', pressed.has(letter)); };

function touch(e) {
  const under = letters.find(letter => letter === document.elementFromPoint(e.clientX, e.clientY)) || null; if (fingers.get(e.pointerId) === under) return;
  fingers.set(e.pointerId, under); show(); if (under) happen('letter', .1, {note: SCALE[letters.indexOf(under)]});
}
title.onpointerdown = e => { if (e.button) return; title.setPointerCapture(e.pointerId); touch(e); };
title.onpointermove = e => { if (fingers.has(e.pointerId)) touch(e); };
title.onpointerup = title.onpointercancel = e => { fingers.delete(e.pointerId); show(); };

// Every button on the desk plays one of the same notes, never the one before
let last = -1;
addEventListener('click', e => {
  if (!e.target.closest('button:not(.plaything)') || !listening()) return;
  const others = SCALE.filter(note => note !== last); last = others[Math.floor(Math.random() * others.length)]; tell({play: 'letter', note: last});
});
