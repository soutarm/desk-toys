// The name someone has given in Options. The shelf says hello, and the mug has their initial. The plane in Blue Ocean reads it too (desk.js there).
// It is kept in this browser and goes nowhere else.
import {$, keep, say} from './touch.js';

const input = $('name'), tidy = text => text.trim().replace(/\s+/g, ' ');
let name = tidy(keep.get('name') || ''), greeted = '';

function show() { $('initial').textContent = [...name].slice(0, 1).join('').toLocaleUpperCase(); }
export function greet() { if (name && name !== greeted) say('Hello ' + name, 2600); greeted = name; }

input.value = name; show();
input.oninput = () => { name = tidy(input.value); keep.set('name', name); show(); };
input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } };
$('options').addEventListener('close', greet);
setTimeout(greet, 900);                         // once the title has landed
