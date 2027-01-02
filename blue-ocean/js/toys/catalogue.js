// Every toy there is. To add one: put its picture in images/ and add a line here.
// Saved choices are remembered by position, so add new toys at the end of a list.
//
// Sizes are in the units the pictures are drawn in: a boat or plane picture is 17 units across.

// len: half length. low, deck: bottom and top of the hull. lift: above 1 floats, and higher rides higher.
// knobs: the points that bump into the glass.
export const BOATS = [
  {name: 'Titanic', image: 'images/boats/titanic.png', len: 7, low: -2.1, deck: 1.6, lift: 2.3, knobs: [[-7.9, 1.9], [8.2, 2.2], [-6.4, -2.1], [7, -2.1], [-6.4, 7], [6.2, 7.2], [-1, 7.6]]},
  {name: 'Row boat', image: 'images/boats/row-boat.png', len: 6, low: -2, deck: 1.4, lift: 2.7, knobs: [[-7.1, 1.7], [7.4, 2.1], [-4.6, -2], [4.6, -2], [-1.4, 6.7]]},
  {name: 'Yacht', image: 'images/boats/yacht.png', len: 6.2, low: -1.8, deck: 1.4, lift: 2.4, knobs: [[-6.8, 1.4], [7.8, 1.9], [-4.6, -1.8], [1, -3.5], [-.2, 11.6], [-5, 3]]},
  {name: 'Battleship', image: 'images/boats/battleship.png', len: 7, low: -2, deck: 1.4, lift: 2.1, knobs: [[-8, 1.5], [8.2, 1.9], [-6.6, -2.1], [6.4, -2.1], [-.4, 8.4]]},
  {name: 'Tug', image: 'images/boats/tug.png', len: 6, low: -2.2, deck: 1.8, lift: 2.1, knobs: [[-7.2, 1.8], [7.5, 2], [-5.4, -2.2], [5.4, -2.2], [-3.6, 6.4], [.6, 9.4]]},
  {name: 'Rubber ducky', image: 'images/boats/rubber-ducky.png', len: 5.2, low: -2.4, deck: 1.8, lift: 3, knobs: [[-7, 3.6], [6.3, .8], [-4.2, -2.4], [4.2, -2.4], [3, 7.9], [7.4, 4.8]]},
  {name: 'Pirate ship', image: 'images/boats/pirate-ship.png', len: 6, low: -2.3, deck: 1.8, lift: 2.3, knobs: [[-7.4, 4], [7.6, 2.8], [-5, -2.3], [4.6, -2.3], [0, 11.6]]},
  {name: 'Speedboat', image: 'images/boats/speedboat.png', len: 6.2, low: -1.8, deck: 1.2, lift: 3, knobs: [[-7.2, 1.4], [8.1, 1.7], [-6, -1.8], [3.6, -1.8], [-1.8, 6.8]]},
  {name: 'Submarine', image: 'images/boats/submarine.png', len: 6.6, low: -2.5, deck: 2.2, lift: 1.55, knobs: [[-7.7, 0], [7.4, 0], [-5, -2.5], [5, -2.5], [2.1, 6.9]]}
];

// size: against a goldfish. slow: how lazily it moves, 1 is normal.
export const FISH = [
  {name: 'Goldfish', image: 'images/fish/goldfish.png', size: 1},
  {name: 'Angelfish', image: 'images/fish/angelfish.png', size: 1},
  {name: 'Puffer', image: 'images/fish/puffer.png', size: 0.95},
  {name: 'Shark', image: 'images/fish/shark.png', size: 1.5},
  {name: 'Swordfish', image: 'images/fish/swordfish.png', size: 1.4},
  {name: 'Whale', image: 'images/fish/whale.png', size: 2.7, slow: 0.5},
  {name: 'Seahorse', image: 'images/fish/seahorse.png', size: 1.15, slow: 0.6},
  {name: 'Anglerfish', image: 'images/fish/anglerfish.png', size: 1.15},
  {name: 'Octopus', image: 'images/fish/octopus.png', size: 1.3, slow: 0.7}
];

// propeller: where its hub sits, and how long the blades are. engine: its pitch, how many times a second it chugs, and how much, 0 to 1
export const PLANES = [
  {name: 'Red plane', image: 'images/planes/red-plane.png', propeller: [7.1, .1, 3.6], engine: [148, 23, .25]},
  {name: 'Biplane', image: 'images/planes/biplane.png', propeller: [6.9, .1, 3.6], engine: [104, 13, .6]},
  {name: 'Jet', image: 'images/planes/jet.png'},
  {name: 'Seaplane', image: 'images/planes/seaplane.png', propeller: [6.7, .5, 3.3], engine: [208, 31, .15]}
];
export const PROPELLER = 'images/planes/propeller.png';
