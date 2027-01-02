// The name of the place is a toy piano: eight white keys, one for each letter, and the black ones between. Several fingers can play, and slide along it.
import {$, happen} from './touch.js';

const WHITE = [0, 2, 4, 5, 7, 9, 11, 12], BLACK = [1, 3, 6, 8, 10];        // semitones above the first key
const board = $('keys'), keys = [...board.children], fingers = new Map();  // which key each finger is on
const noteOf = key => [...WHITE, ...BLACK][keys.indexOf(key)];
const show = () => { const pressed = new Set(fingers.values()); for (const key of keys) key.classList.toggle('down', pressed.has(key)); };

function touch(e) {
  const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.key') || null; if (fingers.get(e.pointerId) === under) return;
  fingers.set(e.pointerId, under); show(); if (under) happen('key', .1, {note: noteOf(under)});
}
board.onpointerdown = e => { if (e.button) return; board.setPointerCapture(e.pointerId); touch(e); };
board.onpointermove = e => { if (fingers.has(e.pointerId)) touch(e); };
board.onpointerup = board.onpointercancel = e => { fingers.delete(e.pointerId); show(); };
