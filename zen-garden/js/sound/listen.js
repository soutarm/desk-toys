// Works out what the garden sounds like just now, for voice.js
import {clamp} from '../config.js';
import {hand} from '../sim/hand.js';
import {TOOLS} from '../sim/tools.js';
import {rocks} from '../sim/rocks.js';
import {breeze} from '../sim/breeze.js';
import {W} from '../sim/sand.js';
import {listening, tell} from './speaker.js';

const QUICK = 170;                // units a second that sounds like a brisk stroke
let x = 0, y = 0, angle = 0, up = true, held = null, tool = -1;
export const heard = {};          // the last news sent, for the tests

export function listen(dt) {
  const spec = TOOLS[hand.tool], same = tool === hand.tool, in_ = hand.lift < .25 && hand.seen > .05, turned = Math.abs(hand.angle - angle) * spec.width * .25;
  const gone = in_ && same && !up ? Math.hypot(hand.x - x, hand.y - y) + turned : 0, down = in_ && up, lifted = rocks.find(rock => rock.held) || null;
  const thud = held && !lifted ? held.r : 0, scrape = lifted && !held ? lifted.r : 0, at = thud ? held.x : lifted ? lifted.x : hand.x;
  x = hand.x; y = hand.y; angle = hand.angle; up = !in_; tool = hand.tool; held = lifted;
  if (!listening()) return;
  tell(Object.assign(heard, {tool: spec.id, speed: clamp(gone / Math.max(dt, .008) / QUICK, 0, 1), side: clamp(at / W * 2 - 1, -1, 1), wind: breeze.at >= 0 ? Math.sin(clamp(breeze.at, 0, 1) * Math.PI) : 0,
    down: down ? 1 : 0, thud: thud ? clamp(thud / 9, .2, 1) : 0, scrape: scrape ? clamp(scrape / 9, .2, 1) : 0}));
}
