// The Tools sheet: which tool, and smoothing the sand
import {settings} from '../state.js';
import {store} from '../storage.js';
import {TOOLS} from '../sim/tools.js';
import {SANDS} from '../render/sands.js';
import {paintTile} from '../render/tool-art.js';
import {$, onSheetChange, wake} from './menus.js';
import {addChoices, check} from './choices.js';

const SIDE = 192;                                 // pixels: sharp at the size the tiles are shown
let painted = -1;

const pick = i => { settings.tool = i; store.set('tool', i); check('tool-tiles', i); };
function paint() {                                // the tiles lie on whichever sand is in the garden
  if (painted === settings.sand) return;
  painted = settings.sand;
  $('tool-tiles').querySelectorAll('canvas').forEach((canvas, i) => paintTile(canvas, i, SANDS[painted].shown));
}

export function initToolPicker(onPick, onSmooth) {
  addChoices('tool-tiles', TOOLS.map(({name}) => ({name, label: true, picture: Object.assign(document.createElement('canvas'), {width: SIDE, height: SIDE})})), i => { pick(i); onPick(i); wake(); });
  const saved = store.get('tool', 0); pick(TOOLS[saved] ? saved : 0);
  $('smooth').onclick = onSmooth;
  onSheetChange(name => { if (name === 'tools') paint(); });
}
