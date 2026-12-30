// The round buttons and the sheets they open, one at a time
export const $ = id => document.getElementById(id);
export const press = (element, on) => element.setAttribute('aria-pressed', on);

const SHEETS = {settings: 'settings-button', toys: 'toys-button', sensors: 'sensors-button'};       // sheet: the button that opens it
const FADE_AFTER = 4000;
const watchers = [];
export const onSheetChange = f => watchers.push(f);        // f(name of the open sheet, or undefined)
export const openSheet = () => Object.keys(SHEETS).find(name => !$(name).hidden);

export function showSheet(name) {                           // no name: close
  for (const sheet in SHEETS) { $(sheet).hidden = sheet !== name; $(SHEETS[sheet]).setAttribute('aria-expanded', sheet === name); }
  for (const f of watchers) f(name);
  wake();
}
function close() {                                          // and put the keyboard back where it was
  const name = openSheet(); showSheet();
  if (name) (name === 'sensors' ? $('settings-button') : $(SHEETS[name])).focus({preventScroll: true});       // that one is inside Settings
}

let fading;
export function wake() {                                    // the buttons fade back after a few seconds
  const controls = $('controls');
  controls.classList.remove('idle'); clearTimeout(fading);
  fading = setTimeout(() => { if (!openSheet() && !controls.querySelector(':focus-visible')) controls.classList.add('idle'); }, FADE_AFTER);
}

export function initMenus() {
  for (const name in SHEETS) $(SHEETS[name]).onclick = () => {
    if (!$(name).hidden) return showSheet();
    showSheet(name); $(name).querySelector('.close').focus({preventScroll: true});       // the keyboard carries on inside the sheet
  };
  for (const button of document.querySelectorAll('.close')) button.onclick = close;
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); if (e.key === 'Tab') wake(); });
  wake();
}
