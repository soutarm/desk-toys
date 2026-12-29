// Sands to choose from. shown: the swatch in Settings. fleck: the odd dark grains.
export const SANDS = [
  {name: 'White', shown: '#e6e1d6', fleck: '#8d877c'},
  {name: 'Cream', shown: '#e2cfa8', fleck: '#8f7450'},
  {name: 'Gold', shown: '#d6ab6a', fleck: '#7d5526'},
  {name: 'Rose', shown: '#d2a08a', fleck: '#7e4a3c'},
  {name: 'Grey', shown: '#aaa9a5', fleck: '#4c4c4c'},
  {name: 'Black', shown: '#55534f', fleck: '#c9c4b8'}
];
const linear = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));
export const shades = i => ({tint: linear(SANDS[i].shown).map(c => c * .84), fleck: linear(SANDS[i].fleck)});
