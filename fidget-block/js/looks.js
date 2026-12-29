// Colours to choose from: the block, then the two colours for its parts. dark and pale go with every one.
export const LOOKS = [
  {name: 'Midnight', block: '#24457c', second: '#ffc93b', third: '#f2467c'},
  {name: 'Cream', block: '#f1e4cb', second: '#ff7a3c', third: '#1fa39b'},
  {name: 'Bubblegum', block: '#ff8fb7', second: '#fff0a8', third: '#7a5cff'},
  {name: 'Lime', block: '#9bd344', second: '#ff5a4d', third: '#2e6bff'},
  {name: 'Coal', block: '#34363d', second: '#ff5a3c', third: '#c9ced8'}
];
const linear = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)), plastic = (hex, rough = .1) => ({tint: linear(hex), metal: 0, rough});
export const materials = i => ({block: plastic(LOOKS[i].block, .22), second: plastic(LOOKS[i].second), third: plastic(LOOKS[i].third), dark: plastic('#1b2433', .16), pale: plastic('#f6f3ea')});
