// The full screen button, shown only where the browser allows it
import {$} from './menus.js';
import {say} from './messages.js';

export function initFullscreen() {
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) return;
  const page = document.documentElement, button = $('fullscreen'), icon = button.querySelector('.icon');
  const isOn = () => document.fullscreenElement || document.webkitFullscreenElement;
  button.hidden = false;
  button.onclick = async () => {
    try { await (isOn() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (page.requestFullscreen || page.webkitRequestFullscreen).call(page)); }
    catch { say('Full screen is not available here.', 3000); }
  };
  const show = () => {
    const on = !!isOn();
    icon.className = 'icon ' + (on ? 'icon-shrink' : 'icon-expand');
    button.title = on ? 'Exit full screen' : 'Full screen'; button.setAttribute('aria-label', on ? 'Exit full screen' : 'Enter full screen');
  };
  document.addEventListener('fullscreenchange', show); document.addEventListener('webkitfullscreenchange', show);
}
