// Works out what the lamp sounds like just now, for voice.js
import {clamp} from '../config.js';
import {settings} from '../state.js';
import {LAMPS} from '../lamps.js';
import {W} from '../sim/wax.js';
import {takeEvents} from '../sim/blobs.js';
import {jolt} from '../sim/currents.js';
import {listening, tell} from './speaker.js';

let shaken = 0;
export const heard = {};          // the last news sent, for the tests

export function listen() {
  const events = takeEvents(), burst = jolt > .3 && shaken <= .3; shaken = jolt;
  if (!listening()) return;
  const common = {heat: settings.heat, candle: LAMPS[settings.lamp].stand === 'candle' ? 1 : 0, part: 0, join: 0, burst: burst ? 1 : 0};
  tell(Object.assign(heard, common));
  for (const {kind, size, x} of events) tell({[kind]: clamp(size / 90, .1, 1), side: clamp(x / W * 2 - 1, -1, 1) * .6});
}
