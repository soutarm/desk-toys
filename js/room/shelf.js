// The shelf: books and a plant that can be dragged into any order. A press without dragging tips a book out and back and turns its part of the music off or on (mix.js), or grows a flower.
import {press} from './mix.js';
import {$, again, happen, keep, moved, say} from './touch.js';

const shelf = $('shelf'), WIDE = 150, EDGE = 9, GAP = 2, LEAN = 8 * Math.PI / 180;        // in units of the shelf, and how far the last book leans on the one before
const wide = thing => +thing.style.getPropertyValue('--width'), high = thing => +thing.dataset.high, isPlant = thing => thing.id === 'plant';
let order = [...shelf.querySelectorAll('.thing')], flowers = 0;

// Stands everything in order. The thing in someone's hand keeps its place free but is not moved.
function arrange(held) {
  const last = order.findLastIndex(thing => !isPlant(thing)), before = order[last - 1], leans = before && !isPlant(before) && before !== held && order[last] !== held && high(before) >= high(order[last]) * .85;
  let x = EDGE;
  order.forEach((thing, i) => {
    const lean = leans && i === last ? LEAN : 0, foot = lean ? Math.sin(lean) * Math.min(high(thing), high(before)) : 0;
    if (i === order.length - 1 && isPlant(thing)) x = Math.max(x, WIDE - EDGE - wide(thing) - 3);       // the plant likes the end
    if (thing !== held) { thing.style.setProperty('--x', (x + foot).toFixed(1)); thing.style.setProperty('--y', 0); thing.style.setProperty('--lean', -lean + 'rad'); }
    thing.place = x; x += foot + wide(thing) * Math.cos(lean) + GAP;
  });
}
const remember = () => keep.set('shelf', order.map(thing => thing.id).join() + ';' + flowers);
function move(thing, to) { order.splice(order.indexOf(thing), 1); order.splice(to, 0, thing); }
function bloom() { [...$('plant').querySelectorAll('.flower')].forEach((flower, i) => flower.classList.toggle('open', i < flowers)); }

function tap(thing) {
  again(thing, 'tipped');
  if (isPlant(thing)) { flowers = (flowers + 1) % 4; bloom(); remember(); happen(flowers ? 'flower' : 'leaves', .2, {note: flowers}); } else { happen('book', .3); press(thing); }
}
for (const thing of order) {
  thing.onpointerdown = e => {
    if (e.button || shelf.querySelector('.held')) return;
    const unit = shelf.offsetWidth / WIDE, from = +thing.style.getPropertyValue('--x'); let dragged = false, last = 0;
    thing.setPointerCapture(e.pointerId);
    thing.onpointermove = now => {
      if (now.pointerId !== e.pointerId) return;
      const [x, y] = moved(e, now); if (!dragged && Math.hypot(x, y) < 7) return;
      if (!dragged) { dragged = true; thing.classList.add('held'); happen('lift', .1); }
      const at = from + x / unit, middle = at + wide(thing) / 2, was = order.indexOf(thing);
      thing.style.setProperty('--x', at.toFixed(1)); thing.style.setProperty('--y', Math.min(6, y / unit - 7).toFixed(1)); thing.style.setProperty('--lean', Math.max(-.25, Math.min(.25, (x - last) * .03)) + 'rad'); last = x;
      const others = order.filter(other => other !== thing), to = others.filter(other => other.place + wide(other) / 2 < middle).length; if (to !== was) { move(thing, to); arrange(thing); happen('slide', .05); }
    };
    thing.onpointerup = thing.onpointercancel = end => {
      if (end.pointerId !== e.pointerId) return;
      thing.onpointermove = thing.onpointerup = thing.onpointercancel = null; thing.classList.remove('held');
      if (dragged) { arrange(); remember(); happen(isPlant(thing) ? 'pot' : 'book', .6); } else if (end.type === 'pointerup') tap(thing);
    };
  };
  thing.onclick = e => { if (!e.detail && !e.pointerType) tap(thing); };          // from a screen reader or by voice. A finger or a mouse has been dealt with above.
  thing.onkeydown = e => {
    const step = {ArrowLeft: -1, ArrowRight: 1}[e.key], to = order.indexOf(thing) + step;
    if (step) { e.preventDefault(); if (order[to]) { move(thing, to); arrange(); remember(); happen('book', .4); say(`${thing.getAttribute('aria-label').split(',')[0]}, ${to + 1} of ${order.length}`); } }
    else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tap(thing); }
  };
}
const [names = '', grown = 0] = (keep.get('shelf') || '').split(';'), saved = names.split(',').map($);
if (saved.length === order.length && order.every(thing => saved.includes(thing))) { order = saved; flowers = Math.min(3, +grown || 0); }
arrange(); bloom();
