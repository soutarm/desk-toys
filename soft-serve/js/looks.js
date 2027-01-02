// Colours to choose from: the machine, and the three that it pours
export const LOOKS = [
  {name: 'Sunshine', body: '#ffc93b', trim: '#ffffff', belt: '#4a5bb0'},
  {name: 'Mint', body: '#7fd9c0', trim: '#fff6e6', belt: '#2b4a56'},
  {name: 'Bubblegum', body: '#ff9cc0', trim: '#fff3f8', belt: '#5a3557'},
  {name: 'Sky', body: '#6db8f2', trim: '#ffffff', belt: '#26406b'},
  {name: 'Cherry', body: '#ef4b52', trim: '#fff6ee', belt: '#3c2530'}
];
export const SCOOPS = [
  {name: 'Classic', each: [['Vanilla', '#fff3d6'], ['Strawberry', '#ff86b3'], ['Chocolate', '#8a4b2c']]},
  {name: 'Fruit', each: [['Mango', '#ffb02e'], ['Raspberry', '#e8365f'], ['Blueberry', '#6d6fe0']]},
  {name: 'Party', each: [['Blue', '#4fc3f7'], ['Lime', '#a4e04a'], ['Grape', '#a863ea']]},
  {name: 'Mint', each: [['Mint', '#9ff0d0'], ['Cream', '#fffaf0'], ['Cocoa', '#5d3524']]},
  {name: 'Sunset', each: [['Lemon', '#ffe75a'], ['Orange', '#ff8a2a'], ['Watermelon', '#ff4d6d']]}
];
const linear = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)), plastic = (hex, shine = .8) => ({tint: linear(hex), shine});
export const SPRINKLES = ['#ff4f8b', '#ffd92e', '#37c5f0', '#63d24b', '#ffffff', '#ff8a2a'].map(linear);
export const scoops = i => SCOOPS[i].each.map(([, colour]) => linear(colour));
export const materials = (look, scoop) => ({
  body: plastic(LOOKS[look].body, .6), trim: plastic(LOOKS[look].trim, .5), belt: plastic(LOOKS[look].belt, .1), dark: plastic('#33406b', .3), steel: plastic('#b9c6e6', .9),
  cherry: plastic('#d81e3a', 1), stem: plastic('#5f8f2f', .2), glass: plastic('#cfeeff', .9), cone: {tint: linear('#f4b25c'), shine: .1, kind: 3}, knobs: SCOOPS[scoop].each.map(([, colour]) => plastic(colour, 1)), cream: {tint: [1, 1, 1], shine: .5, kind: 4}
});
