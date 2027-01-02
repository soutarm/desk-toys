// Remembers the cones between visits: the one under the nozzle and the last few that were made. Each is kept as how its rope was laid, and built again from that.
import {store} from './storage.js';
import {KEEP, belt} from './sim/belt.js';
import {pack, unpack} from './sim/swirl.js';

let kept = '';
export function keepCones() {
  const all = JSON.stringify({now: pack(belt.swirl), made: [...belt.left, ...belt.right].slice(0, KEEP).map(pack), left: belt.left.length}); if (all !== kept) store.write('cones', kept = all);
}
export function bringBack() {
  try {
    const {now, made, left} = JSON.parse(store.read('cones')), all = made.slice(0, KEEP).map(unpack); belt.swirl = unpack(now); belt.left = all.slice(0, left); belt.right = all.slice(left);
  } catch { }                                       // nothing kept, or nothing that makes sense: start with an empty cone
}
