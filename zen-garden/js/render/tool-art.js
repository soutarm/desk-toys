// Paints the tools with code, seen from straight above. Used for the garden and for the tiles in the Tools sheet.
// Everything is in units, with x the way the tool faces and y across it. Each tool is painted twice:
// once for its colours, and once for which way each part faces, with red for x and green for y, so it can be lit.
import {TOOLS} from '../sim/tools.js';

const WOOD = ['#c99a62', '#a97743'], DARK = ['#7a5130', '#5b3a20'], BAMBOO = ['#d8bf7e', '#b99a55'];

// Boxes: back, left, front, right. climb: height at the middle, and how fast the handle climbs away from the sand.
const ART = {
  'wide-rake': {box: [-3, -12.6, 37, 12.6], climb: [1.5, .16], parts: rake},
  'fine-rake': {box: [-3, -9.4, 31, 9.4], climb: [1.3, .16], parts: rake},
  stick: {box: [-1.5, -2, 36, 2], climb: [0, .5], parts: stick},
  board: {box: [-3, -11.5, 3, 11.5], climb: [.8, 0], parts: board}
};
export const artOf = kind => ART[TOOLS[kind].id];

const facing = (x, y) => `rgb(${Math.round(127.5 + x * 127.5)} ${Math.round(127.5 + y * 127.5)} 0)`;
// A rounded bar. along: which way it runs. round: how rounded its faces are, 0 to 1.
function bar({g, normals}, x0, y0, x1, y1, corner, colours, along, round = 1, flat = 0) {
  g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, corner);
  if (normals) {
    const fade = along === 'x' ? g.createLinearGradient(0, y0, 0, y1) : g.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 12; i++) { const t = i / 12 * 2 - 1, n = Math.sign(t) * Math.max(0, (Math.abs(t) - flat) / (1 - flat)) * .96 * round; fade.addColorStop(i / 12, along === 'x' ? facing(0, n) : facing(n, 0)); }
    g.fillStyle = fade; g.fill(); return;
  }
  g.fillStyle = colours[0]; g.fill();
  g.save(); g.clip(); g.strokeStyle = colours[1]; g.lineWidth = .13;                            // the grain of the wood
  const long = along === 'x' ? x1 - x0 : y1 - y0, thick = along === 'x' ? y1 - y0 : x1 - x0;
  for (let i = 0; i < thick / .3; i++) {
    g.globalAlpha = .25 + .45 * ((i * 37 % 11) / 11); g.beginPath();
    for (let t = 0; t <= long; t += .8) { const w = (i + .5) * .3 + .13 * Math.sin(t * .35 + i * 1.7) + .07 * Math.sin(t * .9 + i); if (along === 'x') g.lineTo(x0 + t, y0 + w); else g.lineTo(x0 + w, y0 + t); }
    g.stroke();
  }
  g.restore();
}
function rake(brush, tool) {
  const half = tool.width / 2 - .1, long = tool.teeth * tool.spacing > 18 ? 36 : 30;
  for (let i = 0; i < tool.teeth; i++) { const y = (i - (tool.teeth - 1) / 2) * tool.spacing, w = Math.min(.55, tool.spacing * .2); bar(brush, -2.1, y - w, 1, y + w, w * .9, DARK, 'x'); }
  bar(brush, 0, -.85, long, .85, .85, BAMBOO, 'x');
  bar(brush, -1.15, -half, 1.25, half, .5, WOOD, 'y', .8, .45);
  bar(brush, -1.35, -1.5, 2.6, 1.5, .5, DARK, 'x', .8, .5);
  for (const x of [11, 19.5, 28]) bar(brush, x, -.98, x + .45, .98, .2, ['#a5853f', '#8b6c30'], 'x');       // the joints of the bamboo
}
function stick(brush) {
  bar(brush, -.35, -.5, 7, .5, .5, DARK, 'x');
  bar(brush, 4, -.72, 35, .72, .72, BAMBOO, 'x');
  for (const x of [12.5, 21, 29.5]) bar(brush, x, -.84, x + .4, .84, .2, ['#a5853f', '#8b6c30'], 'x');
}
function board(brush, tool) {
  const half = tool.width / 2 + .4;
  bar(brush, -1.9, -half, 1.9, half, .6, WOOD, 'y', .7, .72);
  bar(brush, -.8, -5, .8, 5, .8, DARK, 'y', 1, .15);
}

// Returns {colours, normals}, two canvases, with this many pixels to a unit
export function paintTool(kind, dots) {
  const {box, parts} = artOf(kind);
  const [colours, normals] = [false, true].map(normals => {
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    canvas.width = Math.ceil((box[2] - box[0]) * dots); canvas.height = Math.ceil((box[3] - box[1]) * dots);
    g.scale(canvas.width / (box[2] - box[0]), canvas.height / (box[3] - box[1])); g.translate(-box[0], -box[1]);
    parts({g, normals}, TOOLS[kind]); return canvas;
  });
  return {colours, normals};
}

// The same light as tool.frag, worked out here for the small pictures. sun: in the tool's own directions.
function light({colours, normals}, sun) {
  const g = colours.getContext('2d'), a = g.getImageData(0, 0, colours.width, colours.height), b = normals.getContext('2d').getImageData(0, 0, colours.width, colours.height).data, long = Math.hypot(...sun);
  for (let i = 0; i < b.length; i += 4) {
    const x = b[i] / 127.5 - 1, y = b[i + 1] / 127.5 - 1, z = Math.sqrt(Math.max(.02, 1 - x * x - y * y)), lit = .45 + 1.35 * Math.max(0, (x * sun[0] + y * sun[1] + z * sun[2]) / long);
    for (let c = 0; c < 3; c++) a.data[i + c] = 255 * Math.pow(Math.min(1, Math.pow(a.data[i + c] / 255, 2.2) * lit), 1 / 2.2);
  }
  g.putImageData(a, 0, 0); return colours;
}

// A tile: the tool at the end of the mark it makes
export function paintTile(canvas, kind, sand) {
  const g = canvas.getContext('2d'), side = canvas.width, tool = TOOLS[kind], view = tool.width > 12 ? 31 : 17, dots = side / view, angle = -Math.PI / 4;
  const sun = [-.7, -.7, .9], c = Math.cos(angle), s = Math.sin(angle), own = [sun[0] * c + sun[1] * s, sun[1] * c - sun[0] * s, sun[2]];
  g.fillStyle = sand; g.fillRect(0, 0, side, side);
  g.save(); g.scale(dots, dots); g.translate(view * .47, view * .53); g.rotate(angle);
  const groove = (y, w) => {                                                                 // dark on the side facing away from the light
    const fade = g.createLinearGradient(0, y - w, 0, y + w);
    [[0, 'transparent'], [.18, '#fff8'], [.36, '#0000'], [.42, '#0007'], [.6, '#0003'], [.8, '#fff7'], [1, 'transparent']].forEach(([at, shade]) => fade.addColorStop(at, shade));
    g.fillStyle = fade; g.fillRect(-60, y - w, 60, w * 2);
  };
  if (tool.board) { for (let y = -30; y < 30; y += 2.6) if (Math.abs(y) > 10) groove(y, 1.3); g.fillStyle = '#0002'; for (let y = -30; y < 30; y += 2.6) g.fillRect(1, y, 60, .8); g.fillStyle = '#fff5'; for (let y = -30; y < 30; y += 2.6) g.fillRect(1, y + .8, 60, .6); }
  else for (let i = 0; i < tool.teeth; i++) groove((i - (tool.teeth - 1) / 2) * tool.spacing, tool.teeth > 1 ? tool.spacing * .5 : tool.groove.reach);
  g.shadowColor = '#0008'; g.shadowBlur = side * .05; g.shadowOffsetX = g.shadowOffsetY = side * .035;
  if (tool.size) {
    const r = tool.size, ball = g.createRadialGradient(-r * .05, -r * .5, r * .05, 0, 0, r);
    [[0, '#eef4ec'], [.12, '#a9beb0'], [.45, '#6b8a7b'], [.85, '#324a42'], [1, '#22342f']].forEach(([at, shade]) => ball.addColorStop(at, shade));
    g.fillStyle = ball; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  } else { const {box} = artOf(kind); g.drawImage(light(paintTool(kind, dots), own), box[0], box[1], box[2] - box[0], box[3] - box[1]); }
  g.restore();
}
