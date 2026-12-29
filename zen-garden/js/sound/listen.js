// Works out what the garden sounds like just now, for voice.js
import {clamp} from '../config.js';
import {hands} from '../sim/hand.js';
import {TOOLS} from '../sim/tools.js';
import {rocks} from '../sim/rocks.js';
import {breeze} from '../sim/breeze.js';
import {W} from '../sim/sand.js';
import {listening, tell} from './speaker.js';

const QUICK = 170;                // units a second that sounds like a brisk stroke
const was = hands.map(() => ({x: 0, y: 0, angle: 0, up: true, tool: -1})), carried = new Set(); let falling = false;      // each tool, and the rocks in the air, a moment ago
export const heard = {};          // the last news sent, for the tests

export function listen(dt) {
  let most = 0, loudest = hands[0], down = 0, thud = 0, scrape = 0, at = null;
  hands.forEach((hand, i) => {
    const before = was[i], spec = TOOLS[hand.tool], inSand = hand.lift < .25 && hand.seen > .05;
    const gone = inSand && before.tool === hand.tool && !before.up ? Math.hypot(hand.x - before.x, hand.y - before.y) + Math.abs(hand.angle - before.angle) * spec.width * .25 : 0;
    if (inSand && before.up) down = 1;
    if (gone > most) { most = gone; loudest = hand; }
    Object.assign(before, {x: hand.x, y: hand.y, angle: hand.angle, up: !inSand, tool: hand.tool});
  });
  for (const rock of rocks) if (rock.held !== carried.has(rock)) { at = rock.x; if (rock.held) { carried.add(rock); scrape = rock.r; } else { carried.delete(rock); thud = rock.r; } }
  if (breeze.shaken > 0 && !falling) { scrape = 9; at = W / 2; } falling = breeze.shaken > 0;       // the whole garden slumping
  if (!listening()) return;
  tell(Object.assign(heard, {tool: TOOLS[loudest.tool].id, speed: clamp(most / Math.max(dt, .008) / QUICK, 0, 1), side: clamp((at ?? loudest.x) / W * 2 - 1, -1, 1), wind: breeze.at >= 0 ? Math.sin(clamp(breeze.at, 0, 1) * Math.PI) : 0,
    down, thud: thud ? clamp(thud / 9, .2, 1) : 0, scrape: scrape ? clamp(scrape / 9, .2, 1) : 0}));
}
