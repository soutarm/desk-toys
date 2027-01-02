// The window: day or night outside, and the room follows
import {$, happen, keep} from './touch.js';

const root = document.documentElement, view = $('window'), theme = document.querySelector('meta[name=theme-color]');
function show(night) { root.classList.toggle('night', night); view.setAttribute('aria-pressed', night); theme.content = night ? '#2c4273' : '#7fdcc0'; }
view.onclick = () => { const night = !root.classList.contains('night'); show(night); keep.set('night', night ? 1 : 0); happen(night ? 'night' : 'day'); };
show(keep.get('night') === '1');
