// The plane that flies past now and then, towing a greeting
import {clamp} from '../config.js';
import {desk} from '../desk.js';
import {settings, state} from '../state.js';
import {W, H} from '../sim/fluid.js';

const LONGEST_BANNER = 5.6;       // in plane half-lengths

// n counts the trips, so the greeting changes each time. name: from Options on the desk, if anyone has given one
export function greeting(n, date = new Date(), name = '') {
  const h = date.getHours();
  const hello = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Good night';
  return [
    name ? 'Hello ' + name : hello,
    'Happy ' + date.toLocaleDateString('en', {weekday: 'long'}),
    name ? hello + ' ' + name : hello,
    'It is ' + date.toLocaleTimeString(globalThis.deskWords?.language === 'zh' ? 'zh-CN' : [], {hour: 'numeric', minute: '2-digit'})
  ][n % 4];
}

// kind: a position in PLANES, or -1 for no plane. A new pick flies past straight away.
export function choosePlane(kind) {
  const {plane} = state;
  plane.wanted = kind >= 0;
  if (plane.wanted) plane.kind = kind;
  plane.flying = false; plane.wait = plane.wanted ? .5 : 3;
}

export function fly(dt) {
  const {plane} = state;
  if (!plane.wanted) return;
  if (!plane.flying) {
    if ((plane.wait -= dt) > 0) return;
    plane.size = Math.min(W, H) * .125; plane.text = greeting(plane.trip++, new Date(), desk.name);
    plane.x = -plane.size; plane.flying = true; plane.sway = plane.push = 0;
  }
  plane.sway += plane.push * dt; plane.push -= (plane.sway * 55 + plane.push * 4) * dt;       // steadies itself after a knock
  plane.time += dt; plane.x += Math.min(W, H) * .15 * dt;
  plane.y = 1 + H * clamp(settings.fill + .24, .77, .9) + Math.sin(plane.time * 1.1) * plane.size * .16 + plane.sway;
  if (plane.x - plane.size * (1.5 + LONGEST_BANNER) > W + 1) { plane.flying = false; plane.wait = 75 + Math.random() * 45; }
}
