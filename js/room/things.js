// The mug, the pencil and the letters of the name
import {$, again, happen} from './touch.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches, mug = $('mug'), pencil = $('pencil');

mug.onclick = () => {
  again(mug, 'clinked'); happen('mug', .4); if (still) return;
  for (let i = 0; i < 6; i++) {                 // puffs of steam, each going its own way
    const puff = Object.assign(document.createElement('i'), {className: 'puff'}), side = (Math.random() - .5) * 260, size = .6 + Math.random() * .9; mug.append(puff);
    puff.animate([{transform: 'scale(.3)', opacity: .9}, {transform: `translate(${side * .5}%, -260%) scale(${size})`, opacity: .7, offset: .5}, {transform: `translate(${side}%, -520%) scale(${size * 1.6})`, opacity: 0}], {duration: 1300 + 500 * Math.random(), delay: i * 90, easing: 'ease-out', fill: 'both'}).onfinish = () => puff.remove();
  }
};

let rolling = false;
pencil.onclick = () => {
  if (rolling) return; rolling = true; happen('pencil', .3);
  const end = () => { rolling = false; }, squash = [1, .55, 1, .55, 1, .55, 1, .55, 1];          // it turns over as it rolls down the desk, and back
  if (still) return end();
  pencil.animate(squash.map((flat, i) => ({transform: `rotate(-6deg) translateY(${Math.sin(i / 8 * Math.PI) * 190}%) scaleY(${flat})`})), {duration: 1100, easing: 'ease-in-out'}).onfinish = end;
};

// Each letter hops and has a note of its own
const title = document.querySelector('h1'); title.setAttribute('aria-label', 'Desk Toys');
let count = 0;
for (const words of [...title.childNodes].filter(node => node.nodeType === 3)) words.replaceWith(...[...words.textContent.trim()].map(letter => Object.assign(document.createElement('span'), {textContent: letter, ariaHidden: 'true', note: count++})));
title.onpointerdown = e => { const letter = e.target.closest('span'); if (!letter) return; again(letter, 'hop'); happen('letter', .15, {note: letter.note}); };
