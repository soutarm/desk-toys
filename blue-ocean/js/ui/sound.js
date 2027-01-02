// Sound, if Options on the desk says so
import {desk, onDesk} from '../desk.js';
import {canSound, onWaiting, setSound, setVolume} from '../sound/speaker.js';
import {$} from './menus.js';
import {say} from './messages.js';

async function follow() {
  if (!canSound) return;
  setVolume(desk.volume); try { await setSound(desk.sound); } catch { say('The sound could not start. Please try again.'); }
}
export function initSound() {
  // Browsers can hold the sound back until the page is touched: on opening it, or after a call or another app. Say so, and let any touch do.
  let waiting = false; onWaiting(now => { waiting = now; $('wake-sound').hidden = !now; });
  const touched = () => { if (waiting) follow(); };
  addEventListener('pointerup', touched, true); addEventListener('keyup', touched, true);
  onDesk(follow); follow();
}
