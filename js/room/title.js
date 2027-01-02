// The letters of the name play a scale, one note each, or a chord in Chinese. Both end an octave above where they start. Several fingers can play at once, and slide from letter to letter.
import {happen} from './touch.js';

const NOTES = {en: [0, 2, 4, 5, 7, 9, 11, 12], zh: [0, 4, 7, 12]};       // semitones above the first
const WORDS = {en: ['Desk', 'Toys'], zh: ['\u684c\u9762', '\u73a9\u5177']};
const title = document.querySelector('h1'), fingers = new Map(); let letters = [];       // which letter each finger is on
const show = () => { const pressed = new Set(fingers.values()); for (const letter of letters) letter.classList.toggle('down', pressed.has(letter)); };

// Spells the name in the language of the page. The letters drop in as soon as their font is here, the lower word first, so that none falls through another. Without it they would be
// thin at first, and then suddenly fat.
function spell() {
  const words = WORDS[window.deskWords.language], half = words[0].length, all = words.join(''); title.classList.remove('here'); fingers.clear();
  title.replaceChildren(...words.map(word => { const line = document.createElement('span'); line.className = 'word'; line.ariaHidden = 'true'; line.append(...[...word].map(letter => { const span = document.createElement('span'); span.dataset.letter = span.textContent = letter; return span; })); return line; }));
  letters = [...title.querySelectorAll('.word span')]; letters.forEach((letter, i) => letter.style.setProperty('--nth', (i + half) % all.length));
  Promise.race([document.fonts.load('1em "Lilita One"', all), new Promise(done => setTimeout(done, 2500))]).catch(() => { }).then(() => title.classList.add('here'));
}
let spelt = window.deskWords.language; spell(); addEventListener('desk-words', () => { if (spelt !== window.deskWords.language) { spelt = window.deskWords.language; spell(); } });

function touch(e) {
  const under = letters.find(letter => letter === document.elementFromPoint(e.clientX, e.clientY)) || null; if (fingers.get(e.pointerId) === under) return;
  fingers.set(e.pointerId, under); show(); if (under) happen('letter', .1, {note: NOTES[spelt][letters.indexOf(under)]});
}
title.onpointerdown = e => { if (e.button) return; title.setPointerCapture(e.pointerId); touch(e); };
title.onpointermove = e => { if (fingers.has(e.pointerId)) touch(e); };
title.onpointerup = title.onpointercancel = e => { fingers.delete(e.pointerId); show(); };
