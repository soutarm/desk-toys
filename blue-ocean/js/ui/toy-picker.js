// The Toys sheet: which boat, fish, plane and background
import {MAX_FISH, clamp} from '../config.js';
import {canRock} from '../device.js';
import {state} from '../state.js';
import {store} from '../storage.js';
import {BOATS, FISH, PLANES} from '../toys/catalogue.js';
import {chooseBoat} from '../toys/boat.js';
import {chooseFish, countFish} from '../toys/fish.js';
import {choosePlane} from '../toys/plane.js';
import {toggleCamera} from '../input/camera.js';
import {BACKDROPS, paintBackdrop} from '../render/backdrop.js';
import {$, press, wake} from './menus.js';
import {showSlider} from './sliders.js';

// One tile for each toy, then one for none if it has a name. onPick gets a position in the list, or -1 for none.
function addTiles(id, toys, none, onPick, role) {
  const tiles = [...toys, ...none ? [{name: none}] : []].map(({name, image, picture}, i) => {
    const button = Object.assign(document.createElement('button'), {title: name, onclick() { onPick(i < toys.length ? i : -1); wake(); }});
    button.setAttribute('aria-label', name); if (role) button.setAttribute('role', role);
    button.append(picture || (image ? Object.assign(document.createElement('img'), {crossOrigin: 'anonymous', loading: 'lazy', src: image, alt: ''}) : Object.assign(document.createElement('span'), {className: 'icon icon-none'})));
    if (role) button.onkeydown = e => {              // one of a set: the arrow keys move along it
      const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!step) return;
      e.preventDefault(); e.stopPropagation(); const next = tiles.at((i + step) % tiles.length); next.focus(); next.click();
    };
    return button;
  });
  $(id).replaceChildren(...tiles);
}
const check = (id, chosen) => [...$(id).children].forEach((tile, i) => { tile.setAttribute('aria-checked', i === chosen); tile.tabIndex = i === chosen ? 0 : -1; });

function setBoat(kind) {
  chooseBoat(kind);
  store.set('boat', state.boat ? 1 : 0); store.set('style', state.boatKind);
  $('boat-name').textContent = state.boat ? BOATS[kind].name : 'None';
  check('boat-tiles', state.boat ? kind : BOATS.length);
}

function setPlane(kind) {
  choosePlane(kind);
  store.set('plane', state.plane.wanted ? 1 : 0); store.set('craft', state.plane.kind);
  $('plane-name').textContent = state.plane.wanted ? PLANES[kind].name : 'None';
  check('plane-tiles', state.plane.wanted ? kind : PLANES.length);
}

function setBackdrop(kind) {
  state.backdrop = kind; store.set('backdrop', kind);
  $('backdrop-name').textContent = BACKDROPS[kind].name; check('backdrop-tiles', kind);
}

function showFish() {
  const {fish, fishKinds} = state, n = fish.length;
  $('fish-name').textContent = !n ? 'None' : fishKinds.length === 1 ? FISH[fishKinds[0]].name : fishKinds.length + ' kinds';
  $('fish-count').value = n; showSlider('fish-count', n || 'none');
  [...$('fish-tiles').children].forEach((tile, i) => press(tile, i < FISH.length ? n > 0 && fishKinds.includes(i) : !n));
}
function setFishCount(n) {
  countFish(n); store.set('swim', n > 0 ? 1 : 0); if (n) store.set('shoal', n);
  showFish();
}
function setFishKinds(kinds) {
  chooseFish(kinds); store.set('mix', kinds.reduce((bits, k) => bits | 1 << k, 0));
  showFish();
}
function pickFish(kind) {                       // any number of kinds can be in at once
  const {fish, fishKinds} = state;
  if (kind < 0) return setFishCount(0);
  const kinds = !fish.length ? [kind] : fishKinds.includes(kind) ? fishKinds.filter(k => k !== kind) : [...fishKinds, kind].sort((a, b) => a - b);
  if (!kinds.length) return setFishCount(0);    // taking the last kind out empties the tank
  setFishKinds(kinds);
  if (fish.length < kinds.length) setFishCount(Math.max(kinds.length, fish.length || store.get('shoal', 1)));       // room for one of each
}

export function initToyPicker() {
  addTiles('boat-tiles', BOATS, 'No boat', setBoat, 'radio');
  addTiles('fish-tiles', FISH, 'No fish', pickFish);
  addTiles('plane-tiles', PLANES, 'No plane', setPlane, 'radio');
  addTiles('backdrop-tiles', BACKDROPS.map(({name}, i) => ({name, picture: paintBackdrop(i, 180, 150)})), '', kind => { setBackdrop(kind); if (state.camera.live) toggleCamera(); }, 'radio');       // the camera would be in front of it
  $('fish-count').max = MAX_FISH;
  $('fish-count').oninput = () => { setFishCount(+$('fish-count').value); wake(); };

  // what was in the tank last time
  const saved = (key, list, fallback) => clamp(store.get(key, fallback) | 0, 0, list.length - 1);
  setBoat(store.get('boat', 1) ? saved('style', BOATS, state.boatKind) : -1);
  setPlane(store.get('plane', 1) ? saved('craft', PLANES, 0) : -1); state.plane.wait = 3;
  setBackdrop(saved('backdrop', BACKDROPS, 0));
  if (!canRock) { for (const tile of $('plane-tiles').children) tile.disabled = true; $('plane-name').textContent = 'Off for less motion'; }       // the device asks for less motion
  const mix = store.get('mix', 8), kinds = FISH.map((_, i) => i).filter(i => mix & 1 << i);
  setFishKinds(kinds.length ? kinds : state.fishKinds);
  setFishCount(store.get('swim', 1) ? clamp(store.get('shoal', 1), 1, MAX_FISH) : 0);
}
