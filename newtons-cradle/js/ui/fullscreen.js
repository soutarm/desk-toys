// The full screen button, shown only where the browser allows it, and not in the installed app, which has the screen to itself
import {$} from './menus.js';
import {say} from './messages.js';

const APP_MODES = ['standalone', 'fullscreen'].map(mode => matchMedia(`(display-mode: ${mode})`));
const inApp = () => navigator.standalone || /DeskToysApp/.test(navigator.userAgent) || APP_MODES.some(mode => mode.matches);

export function initFullscreen() {
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) return;
  const page = document.documentElement, button = $('fullscreen'), icon = button.querySelector('.icon');
  const isOn = () => document.fullscreenElement || document.webkitFullscreenElement;
  const place = () => { button.hidden = !isOn() && inApp(); };             // a browser tab made full screen looks like the app too, but needs its way back
  place(); for (const mode of APP_MODES) mode.addEventListener('change', place);
  button.onclick = async () => {
    try { await (isOn() ? (document.exitFullscreen || document.webkitExitFullscreen).call(document) : (page.requestFullscreen || page.webkitRequestFullscreen).call(page)); }
    catch { say('Full screen is not available here.', 3000); }
  };
  const show = () => {
    place();
    const on = !!isOn();
    icon.className = 'icon ' + (on ? 'icon-shrink' : 'icon-expand');
    button.title = on ? 'Exit full screen' : 'Full screen'; button.setAttribute('aria-label', on ? 'Exit full screen' : 'Enter full screen');
  };
  document.addEventListener('fullscreenchange', show); document.addEventListener('webkitfullscreenchange', show);
}
