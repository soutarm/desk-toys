// Colours to choose from: the machine, and the three that it pours
export const LOOKS = [
  {name: 'Mint', body: '#7fd9c0', trim: '#fff6e6', belt: '#2b4a56'},
  {name: 'Bubblegum', body: '#ff9cc0', trim: '#fff3f8', belt: '#5a3557'},
  {name: 'Sky', body: '#6db8f2', trim: '#ffffff', belt: '#26406b'},
  {name: 'Sunshine', body: '#ffcf4a', trim: '#fffaf0', belt: '#6a4a24'},
  {name: 'Cherry', body: '#ef4b52', trim: '#fff6ee', belt: '#3c2530'}
];
export const SCOOPS = [
  {name: 'Classic', each: [['Vanilla', '#fff0cd'], ['Strawberry', '#ff8fb0'], ['Chocolate', '#74422a']]},
  {name: 'Fruit', each: [['Mango', '#ffb02e'], ['Raspberry', '#e8365f'], ['Blueberry', '#6d6fe0']]},
  {name: 'Party', each: [['Blue', '#4fc3f7'], ['Lime', '#a4e04a'], ['Grape', '#a863ea']]},
  {name: 'Mint', each: [['Mint', '#9ff0d0'], ['Cream', '#fffaf0'], ['Cocoa', '#5d3524']]},
  {name: 'Sunset', each: [['Lemon', '#ffe75a'], ['Orange', '#ff8a2a'], ['Watermelon', '#ff4d6d']]}
];
const linear = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2)), plastic = (hex, rough = .12) => ({tint: linear(hex), metal: 0, rough});
export const scoops = i => SCOOPS[i].each.map(([, colour]) => linear(colour));
export const materials = (look, scoop) => ({
  body: plastic(LOOKS[look].body, .18), trim: plastic(LOOKS[look].trim, .14), belt: plastic(LOOKS[look].belt, .45), dark: plastic('#26303d', .2), steel: {tint: [.9, .92, .95], metal: 1, rough: .08},
  cone: {tint: linear('#e9a655'), metal: 0, rough: .5, kind: 3}, knobs: SCOOPS[scoop].each.map(([, colour]) => plastic(colour, .08)), cream: {tint: [1, 1, 1], metal: 0, rough: .34, kind: 4}
});
