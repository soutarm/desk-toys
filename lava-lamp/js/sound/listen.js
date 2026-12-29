// Works out what the lamp sounds like just now, for voice.js
import {clamp} from '../config.js';
import {settings, state} from '../state.js';
import {LAMPS} from '../lamps.js';
import {vx, vy, count, W} from '../sim/wax.js';
import {takeEvents} from '../sim/blobs.js';
import {jolt} from '../sim/currents.js';
import {listening, tell} from './speaker.js';

let shaken = 0, flow = 0;
export const heard = {};          // the last news sent, for the tests

export function listen(running) {                          // running: 1 when the wax is moving, 0 when it is paused
  const events = takeEvents(), burst = jolt > .3 && shaken <= .3; shaken = jolt;
  if (!listening()) return;
  let speed = 0; for (let k = 0; k < count; k += 4) speed += Math.hypot(vx[k], vy[k]);
  flow = clamp((speed / Math.max(1, count / 4) - 3) / 40, 0, 1);
  const {finger} = state, common = {heat: settings.heat, candle: LAMPS[settings.lamp].stand === 'candle' ? 1 : 0, flow: flow * running, touch: finger.on ? clamp(Math.hypot(finger.sx, finger.sy) / 60, 0, 1) : 0, part: 0, join: 0, burst: burst ? 1 : 0};
  tell(Object.assign(heard, common));
  for (const {kind, size, x} of events) tell({[kind]: clamp(size / 90, .1, 1), side: clamp(x / W * 2 - 1, -1, 1) * .6});
}
