// Small helpers for the things in the room
import {buzz} from '../options.js';
import {listening, tell} from '../sound/speaker.js';

export const $ = id => document.getElementById(id);
export const keep = {
  get(key) { try { return localStorage.getItem('desk-' + key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem('desk-' + key, value); } catch { } }
};
// What happened, to be heard and felt. much: 0 to 1
export function happen(play, much = .3, more) { if (listening()) tell({play, ...more}); buzz(Math.round(8 + 14 * much), .15 + .6 * much); }
// Words on the edge of the shelf, for a moment
let hide;
export function say(words, long = 1500) { const label = $('shelf-label'); label.textContent = words; label.style.fontSize = ''; const spare = label.clientWidth * .94 / label.scrollWidth;
  if (spare < .94) label.style.fontSize = parseFloat(getComputedStyle(label).fontSize) * spare + 'px';            // smaller letters for a long name
  label.classList.add('shown'); clearTimeout(hide); hide = setTimeout(() => label.classList.remove('shown'), long); }
// Plays an animation that a class starts, from the beginning each time
export function again(element, name) { element.classList.remove(name); element.getBoundingClientRect(); element.classList.add(name); element.onanimationend = () => element.classList.remove(name); }
// How far a finger has moved across and down the page, which may be turned in the phone
export function moved(from, e) {
  const x = e.clientX - from.clientX, y = e.clientY - from.clientY;
  return {0: [x, y], 90: [y, -x], 180: [-x, -y], 270: [-y, x]}[deskTurn.turn];
}
