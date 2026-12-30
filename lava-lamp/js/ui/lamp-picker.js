// The row of lamps in Settings. Each picture is drawn from the lamp's own description, in the colours chosen.
import {settings} from '../state.js';
import {store} from '../storage.js';
import {LAMPS} from '../lamps.js';
import {paintLamp, tracePart} from '../render/metal.js';
import {$, wake} from './menus.js';

const WIDE = 44, HIGH = 54;       // CSS pixels

function paintTile(canvas, lamp) {
  const sharp = Math.max(2, devicePixelRatio || 1), x = canvas.getContext('2d');
  canvas.width = WIDE * sharp; canvas.height = HIGH * sharp;
  const scale = Math.min(HIGH * .94 / lamp.tall, WIDE * .96 / lamp.wide) * sharp;
  x.translate(canvas.width / 2, canvas.height / 2 + lamp.tall / 2 * scale); x.scale(scale, -scale);
  tracePart(x, lamp.glass, 0, 0); x.fillStyle = `hsl(${settings.lightHue} 72% 46%)`; x.fill();
  x.save(); x.clip(); x.fillStyle = `hsl(${settings.waxHue} 95% 55%)`;
  const low = lamp.glass[0][0], high = lamp.glass[lamp.glass.length - 1][0], tall = high - low;
  for (const [a, b, r, t] of [[0, 0, 16, .11], [-3, .42, 7, .13], [4, .66, 4.5, .08]]) { x.beginPath(); x.ellipse(a, low + b * tall, r, t * tall, 0, 0, 7); x.fill(); }
  x.restore(); paintLamp(x, lamp);
}

export function showLamps() {
  $('lamp-name').textContent = LAMPS[settings.lamp].name;
  [...$('lamp-tiles').children].forEach((tile, i) => { tile.setAttribute('aria-checked', i === settings.lamp); tile.tabIndex = i === settings.lamp ? 0 : -1; paintTile(tile.firstChild, LAMPS[i]); });
}
export function chooseLamp(i) { settings.lamp = i; store.set('lamp', i); showLamps(); }

export function initLampPicker() {
  settings.lamp = Math.min(LAMPS.length - 1, Math.max(0, store.get('lamp', 0) | 0));
  $('lamp-tiles').replaceChildren(...LAMPS.map(({name}, i) => {
    const tile = Object.assign(document.createElement('button'), {title: name, onclick() { chooseLamp(i); wake(); }});
    tile.setAttribute('role', 'radio'); tile.setAttribute('aria-label', name); tile.append(document.createElement('canvas'));
    tile.onkeydown = e => {                          // the arrow keys move along the row
      const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!step) return;
      e.preventDefault(); e.stopPropagation(); const next = [...$('lamp-tiles').children].at((i + step) % LAMPS.length); next.focus(); next.click();
    };
    return tile;
  }));
}
