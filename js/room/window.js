// The window: day or night outside, and the room follows. A rooster stands on the hill by day, and an owl sits on the ledge outside by night. 'switched' lets the light behind the name flicker on, but not each time the page opens.
import {$, happen, keep} from './touch.js';

const root = document.documentElement, view = $('window'), theme = document.querySelector('meta[name=theme-color]');
function show(night) { root.classList.toggle('night', night); view.setAttribute('aria-pressed', night); theme.content = night ? '#2c4273' : '#7fdcc0'; }
view.onclick = () => { const night = !root.classList.contains('night'); root.classList.add('switched'); show(night); keep.set('night', night ? 1 : 0); happen(night ? 'night' : 'day'); };
show(keep.get('night') === '1');
