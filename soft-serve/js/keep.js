// Remembers everything on the belt and the desk between visits, as a few numbers for each bead and each topping
import {SCOOPS} from './looks.js';
import {store} from './storage.js';
import {belt} from './sim/belt.js';
import {MOST, cream, rebuild} from './sim/cream.js';
import {bringToppings, keepToppings} from './sim/toppings.js';

let kept = '';
export function keepCream() {
  const {n, at, colours, joined, still, loose} = cream, list = []; for (let i = 0; i < n; i++) { const a = i * 3, part = k => Math.round((loose[i] ? Math.sqrt(colours[a + k]) : colours[a + k]) * 20); list.push(Math.round(at[a] * 100), Math.round(at[a + 1] * 100), Math.round(at[a + 2] * 100), part(0) * 441 + part(1) * 21 + part(2), joined[i] + 2 * still[i] + 8 * cream.set[i] + 64 * loose[i]); }
  const all = JSON.stringify({belt: Math.round(belt.to * 1000) / 1000, list, ...keepToppings()}); if (all !== kept) store.write('cream', kept = all);
}
export function bringBack() {
  try {
    const {belt: to, list, ...tops} = JSON.parse(store.read('cream')), n = list.length / 5; if (n > MOST || n % 1 || !list.every(Number.isFinite) || !Number.isFinite(to)) return;
    for (let i = 0; i < n; i++) { const [x, y, z, c, how] = list.slice(i * 5, i * 5 + 5); cream.at.set([x / 100, y / 100, z / 100], i * 3); const lump = how >> 6 & 1; cream.loose[i] = lump; cream.colours.set([Math.floor(c / 441) / 20, Math.floor(c / 21) % 21 / 20, c % 21 / 20].map(v => lump ? v * v : v), i * 3); cream.joined[i] = i ? how % 2 : 0; cream.still[i] = Math.min(2, how >> 1 & 3); cream.set[i] = (how >> 3 & 7) % SCOOPS.length; }
    cream.n = n; belt.at = belt.to = to; rebuild(); bringToppings(tops, to);
  } catch { }                                       // nothing kept, or nothing that makes sense: start clean
}
