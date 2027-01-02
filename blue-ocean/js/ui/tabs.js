// The tabs in Settings, worked by touch or by the arrow keys. The one last open is remembered.
import {store} from '../storage.js';
import {$, wake} from './menus.js';

const tabs = [...document.querySelectorAll('#tabs button')];
export const openTab = () => tabs.find(tab => tab.getAttribute('aria-selected') === 'true').getAttribute('aria-controls');

export function showTab(i) {
  tabs.forEach((tab, k) => { tab.setAttribute('aria-selected', k === i); tab.tabIndex = k === i ? 0 : -1; $(tab.getAttribute('aria-controls')).hidden = k !== i; });
  $('reset').textContent = 'Reset ' + tabs[i].textContent.toLowerCase(); store.set('tab', i);
}
export function initTabs() {
  tabs.forEach((tab, i) => {
    tab.onclick = () => { showTab(i); wake(); };
    tab.onkeydown = e => {
      const step = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!step) return;
      e.preventDefault(); e.stopPropagation(); const next = (i + step + tabs.length) % tabs.length; tabs[next].focus(); showTab(next);
    };
  });
  showTab(tabs[store.get('tab', 0)] ? store.get('tab', 0) : 0);
}
