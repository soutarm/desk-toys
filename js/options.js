// Options: the things that are the same for every toy. They are kept in the browser under names that start with desk-, and each toy reads them from there
// (js/desk.js in its folder). Also plays the music, and the sound of each toy as it is picked up.
import {GOODBYE, canSound, listening, onWaiting, sayGoodbye, setSound, setVolume, tell} from './sound/speaker.js';

const $ = id => document.getElementById(id);
const read = key => { try { return localStorage.getItem(key); } catch { return null; } }, write = (key, value) => { try { localStorage.setItem(key, value); } catch { } };
const choice = (key, otherwise) => { const saved = read('desk-' + key); return saved === null ? otherwise : saved === '1'; };
const before = ['tank', 'lava', 'zen', 'cradle', 'fidget'].some(toy => read(toy + '-sound') === '1');        // each toy used to have a Sound button of its own
const app = window.DeskToysApp, canBuzz = !!app?.feel || typeof navigator.vibrate === 'function' && matchMedia('(pointer:coarse)').matches;
export const buzz = (long, strong) => { if (!canBuzz || !on.buzz) return; if (app?.feel) app.feel(long + '', Math.round(255 * strong) + ''); else navigator.vibrate(long); };

const on = {sound: choice('sound', before), music: choice('music', true), buzz: choice('buzz', true)};
const press = (button, pressed) => button.setAttribute('aria-pressed', pressed);

function show() {
  const sound = on.sound && canSound;
  for (const id of ['sound', 'sound-button']) { press($(id), sound); $(id).disabled = !canSound; }
  $('sound-button').firstElementChild.className = 'icon icon-' + (sound ? 'sound' : 'muted'); $('sound-button').title = $('sound-button').ariaLabel = sound ? 'Turn sound off' : 'Turn sound on';
  press($('music'), on.music && sound); $('music').disabled = !sound; $('volume').disabled = !sound;
  press($('buzz'), on.buzz && canBuzz); $('buzz').disabled = !canBuzz;
  press($('turn'), deskTurn.on); $('turn').disabled = !deskTurn.possible;
  $('volume').nextElementSibling.textContent = $('volume').value + '%';
}
async function follow() {                       // makes the sound match
  show(); if (!canSound) return;
  setVolume($('volume').value / 100);
  try { await setSound(on.sound); if (on.sound) tell({music: on.music ? 1 : 0}); } catch { on.sound = false; show(); }
}
export const musicPlaying = () => on.sound && on.music && listening();
function flip(what) { on[what] = !on[what]; write('desk-' + what, on[what] ? 1 : 0); return follow(); }

$('volume').value = read('desk-volume') ?? $('volume').defaultValue;
$('volume').oninput = () => { write('desk-volume', $('volume').value); setVolume($('volume').value / 100); show(); };
$('sound').onclick = $('sound-button').onclick = () => flip('sound');
$('music').onclick = () => flip('music');
$('buzz').onclick = () => { flip('buzz'); buzz(20, .5); };
$('turn').onclick = async () => { const allowed = await deskTurn.set(!deskTurn.on); show(); $('turn-note').hidden = allowed; };

// ---------- the menu itself
const options = $('options');
$('options-button').onclick = () => { $('turn-note').hidden = true; show(); options.showModal(); };
options.addEventListener('click', e => { if (e.target === options) options.close(); });          // a press outside it
const SIDES = {0: 'Upright', 90: 'On its left', 180: 'Upside down', 270: 'On its right'};
setInterval(() => {
  if (!options.open || !$('sensors').open) return;
  const {heard, side, screen, x, y} = deskTurn.details, rows = [['Motion sensors', heard ? 'Working' : 'No readings'], ['Phone', heard ? SIDES[side] : 'Not known'], ['Pull across', heard ? x.toFixed(2) + ' g' : 'None'], ['Pull along', heard ? y.toFixed(2) + ' g' : 'None'], ['Turned by the phone', screen + '\u00b0'], ['Turned by the page', deskTurn.turn + '\u00b0']];
  $('sensor-list').replaceChildren(...rows.flatMap(([name, value]) => [Object.assign(document.createElement('dt'), {textContent: name}), Object.assign(document.createElement('dd'), {textContent: value})]));
}, 250);

// ---------- sounds
let waiting = false; onWaiting(now => { waiting = now; $('sound-hint').hidden = !now; });
const touched = () => { if (waiting) follow(); };
addEventListener('pointerup', touched, true); addEventListener('keyup', touched, true);
$('toys').addEventListener('click', e => {
  const link = e.target.closest('a'); if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  buzz(14, .4); if (!listening()) return;
  e.preventDefault(); tell({play: link.getAttribute('href').replace('/', '')}); sayGoodbye(); setTimeout(() => location.assign(link.href), GOODBYE);       // the music fades while the toy is picked up
});
addEventListener('click', e => { if (e.target.closest('button:not(.plaything)') && listening()) tell({play: 'button'}); });
addEventListener('pageshow', e => { if (e.persisted) follow(); });                                            // back from a toy, as it was left
follow();
