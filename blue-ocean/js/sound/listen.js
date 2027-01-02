// Works out what the tank sounds like just now, for voice.js
import {clamp} from '../config.js';
import {settings, state} from '../state.js';
import {px, vx, vy, foam, count, gW, W, R} from '../sim/fluid.js';
import {bubbles} from '../sim/bubbles.js';
import {PLANES} from '../toys/catalogue.js';
import {listening, tell} from './speaker.js';

const SKIP = 5;                   // looks at one bit of liquid in five
let wasX = 0, wasY = 0;
export const heard = {};          // the last news sent, for the tests

export function listen(dt, hits = []) {
  const {boat, plane} = state, [pitch, chug, throb] = PLANES[plane.kind].engine || [150, 0, 0], knock = boat?.knock || 0; if (boat) boat.knock = 0;
  if (!listening() || !count) return;
  for (const {kind, hard, size, x} of hits) tell({[kind === 'plane' ? 'clank' : 'nudge']: hard, size, from: clamp(x / W * 2 - 1, -.8, .8)});
  let speed = 0, x = 0, y = 0, air = 0, busy = 0, side = 0;
  for (let k = 0; k < count; k += SKIP) {
    const u = vx[k], v = vy[k], s2 = u * u + v * v;
    speed += Math.sqrt(s2); x += u; y += v; air += foam[k]; busy += s2; side += s2 * px[k];
  }
  const n = Math.ceil(count / SKIP) * R; speed /= n; x /= n; y /= n; air /= n / R;
  const thrown = Math.hypot(x - wasX, y - wasY) / Math.max(dt, .008); wasX = x; wasY = y;
  tell(Object.assign(heard, {
    move: clamp((speed - 1.5) / 52, 0, 1), rush: clamp((thrown - 12) / 260, 0, 1) * clamp(speed / 24, 0, 1),
    fizz: clamp(air * 2.4 + bubbles.length / 1100, 0, 1), side: busy ? clamp((side / busy / gW - .5) * 1.6, -.8, .8) : 0,
    thick: 1 - (settings.flip - .446) / .55, glug: boat?.under ? 1 : 0, knock: clamp(knock / 160, 0, 1), at2: boat ? clamp(boat.x / W * 2 - 1, -.8, .8) : 0,
    plane: plane.flying ? 1 - .55 * Math.min(1, Math.abs(plane.x / W - .5) * 1.6) : 0, jet: PLANES[plane.kind].propeller ? 0 : 1, pitch, chug, throb, at: clamp(plane.x / W * 2 - 1, -1, 1)
  }));
}
