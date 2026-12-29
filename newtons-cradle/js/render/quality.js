// How much work goes into the picture, from the Quality slider. Each level is built into the shader, so that what is left out costs nothing.
// looks, mirrors and barsShade are explained at the top of cradle.frag. most: pixels, however big the window is
export const LEVELS = [
  {name: 'Fast', looks: 1, mirrors: 0, barsShade: false, most: 1.0e6},         // the metal shows the room, but not the other balls
  {name: 'Medium', looks: 2, mirrors: 1, barsShade: true, most: 2.0e6},        // the balls show each other, once
  {name: 'Best', looks: 4, mirrors: 9, barsShade: true, most: 9.0e6}           // and themselves in each other, and so on
];
export const setUp = ({looks, mirrors, barsShade}) => `const int LOOKS = ${looks}, MIRRORS = ${mirrors};\nconst bool BARS_SHADE = ${barsShade};\n`;
