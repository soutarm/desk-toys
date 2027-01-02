// Fills the coloured part of a slider, and the reading beside it
import {$} from './menus.js';

export function showSlider(id, reading) {
  const input = $(id), at = (input.value - input.min) / (input.max - input.min);
  input.style.setProperty('--at', `calc(13px + (100% - 26px) * ${at})`);
  if (reading != null) { input.nextElementSibling.textContent = reading; input.setAttribute('aria-valuetext', reading); }
}
