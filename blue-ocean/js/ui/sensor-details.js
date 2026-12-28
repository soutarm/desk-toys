// The Sensor details sheet: what tilt is receiving, for working out why it does not
import {isApple, isPhone, isEmbedded, screenAngle} from '../device.js';
import {state} from '../state.js';
import {pull, readings} from '../input/motion.js';
import {allowed} from '../input/permissions.js';
import {$, onSheetChange} from './menus.js';

const plain = error => error.replace(/Error$/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
const rows = () => {
  const on = state.tilting, {heard, empty, asked, error} = readings;
  return [
    ['Tilt', on ? 'On' : 'Off'],
    ['Sideways pull', on ? pull.x.toFixed(2) + ' g' : 'None'],
    ['Upright pull', on ? (-pull.y).toFixed(2) + ' g' : 'None'],
    ['Readings', heard ? heard.toLocaleString() + (empty ? `, ${empty.toLocaleString()} empty` : '') : 'None yet'],
    ['Page permission', allowed.motion || 'Not needed'],
    ['Browser permission', plain(asked)],
    ['Sensor error', on || !error ? 'None' : plain(error).toLowerCase()],
    ['Screen angle', screenAngle() + '\u00b0'],
    ['Page', isEmbedded ? 'Embedded' : 'Standalone'],
    ['Device', isApple ? 'iPhone or iPad' : isPhone ? 'Android or other phone' : 'Computer']
  ];
};
function report() {
  $('sensor-list').replaceChildren(...rows().flatMap(([name, value]) => [
    Object.assign(document.createElement('dt'), {textContent: name}),
    Object.assign(document.createElement('dd'), {textContent: value[0].toUpperCase() + value.slice(1)})
  ]));
}
export function initSensorDetails() {
  onSheetChange(name => { if (name === 'sensors') report(); });
  setInterval(() => { if (!$('sensors').hidden) report(); }, 250);
}
