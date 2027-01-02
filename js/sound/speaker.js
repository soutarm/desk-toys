// Turns the sound on and off, and passes it news of the desk. The sound itself is made in voice.js.
// Browsers only allow sound after a tap, on this page or on the one that led to it. Until then it waits, and onWaiting says so.
let context, voice, volume, opening, on = false, loud = .6, told = false, tellWaiting = () => { }, mix;

export const canSound = !!(window.AudioContext && window.AudioWorkletNode);
export const listening = () => on && !!voice && context.state === 'running';
export const tell = news => voice.port.postMessage(news);

export function setMix(off) { mix = off; if (voice) tell({off}); }       // the parts of the music that are turned off

// Calls back with true when there should be sound but the browser is holding it back, and false once it plays
export function onWaiting(call) { tellWaiting = call; }
const PATIENCE = 500;                         // milliseconds: sound can take a moment to start, and that is not waiting
let check;
function look() {
  clearTimeout(check); const held = () => on && !!voice && context.state !== 'running' && !document.hidden, say = now => { if (now !== told) tellWaiting(told = now); };
  if (held()) check = setTimeout(() => say(held()), PATIENCE); else say(false);
}

async function open() {
  context = new AudioContext({latencyHint: 'interactive'}); context.onstatechange = look;
  volume = new GainNode(context, {gain: 0});
  volume.connect(new DynamicsCompressorNode(context, {threshold: -9, knee: 6, ratio: 12, attack: .003, release: .2})).connect(context.destination);
  await context.audioWorklet.addModule(import.meta.resolve('./voice.js'));
  voice = new AudioWorkletNode(context, 'voice', {numberOfInputs: 0, outputChannelCount: [2]}); voice.connect(volume); if (mix) tell({off: mix});
}
const fade = to => { volume.gain.cancelScheduledValues(context.currentTime); volume.gain.setTargetAtTime(to, context.currentTime, .08); };
// Everything dies away gently. Leaving a page cuts its sound dead, so this is how long to wait first, in milliseconds.
export const GOODBYE = 800;
export function sayGoodbye() { volume.gain.cancelScheduledValues(context.currentTime); volume.gain.setTargetAtTime(0, context.currentTime + .1, .17); }

export async function setSound(wanted) {
  on = wanted;
  if (on) {
    if (!opening) { opening = open(); opening.catch(() => { context?.close(); context = voice = opening = null; }); }
    context?.resume(); await opening;
    if (on) fade(loud * loud * 1.6);
  } else if (context) { fade(0); setTimeout(() => { if (!on) context.suspend(); }, 500); }
  look();
}
export function setVolume(share) { loud = share; if (voice && on) fade(loud * loud * 1.6); }       // 0 to 1

document.addEventListener('visibilitychange', () => { if (context && on) document.hidden ? context.suspend() : context.resume(); look(); });
