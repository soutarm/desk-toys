// The name someone has given in Options. The shelf says hello, and the mug has their initial. The plane in Blue Ocean reads it too (desk.js there).
// It is kept in this browser and goes nowhere else.
import {$, keep, say} from './touch.js';

const input = $('name'), tidy = text => text.trim().replace(/\s+/g, ' ');
// Its first letter, which can be made of several characters
const first = text => window.Intl?.Segmenter ? [...new Intl.Segmenter().segment(text)][0]?.segment || '' : [...text][0] || '';
let name = tidy(keep.get('name') || ''), greeted = '';

function show() { $('initial').textContent = first(name).toLocaleUpperCase(); }
export function greet() { if (name && name !== greeted) say('Hello ' + name, 2600); greeted = name; }

input.value = name; show();
input.oninput = () => { name = tidy(input.value); keep.set('name', name); show(); };
input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } };
$('options').addEventListener('close', greet);
setTimeout(greet, 900);                         // once the title has landed
