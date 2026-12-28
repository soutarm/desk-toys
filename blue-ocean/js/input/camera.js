// The camera behind the glass. Frames go straight to the screen and nowhere else.
import {isPhone, isEmbedded} from '../device.js';
import {state} from '../state.js';
import {session} from '../storage.js';
import {say} from '../ui/messages.js';
import {allowed, permissionsReady, mustAsk, askHost, notInApp} from './permissions.js';

const {camera} = state;
const video = camera.video = Object.assign(document.createElement('video'), {muted: true, playsInline: true, autoplay: true});
video.setAttribute('playsinline', '');
let stream = null, lenses = [], lens = 0;
let ownZoom = null, wantedZoom = 0;                // ownZoom: the camera's zoom range, where the browser offers it

const watchers = [];
export const onCameraChange = f => watchers.push(f);     // f({live, zoom, lenses}): zoom is what to show, such as "1.0x"
let shownZoom = '';
const changed = () => { for (const f of watchers) f({live: camera.live, zoom: shownZoom, lenses: camera.live ? lenses.length : 0}); };

const endStream = () => { if (stream) for (const track of stream.getTracks()) track.stop(); };
function stop() { endStream(); stream = null; camera.live = false; video.srcObject = null; changed(); }

// 0 to 1. Uses the camera's own zoom where there is one (that can go wider than 1x), otherwise a crop of the picture.
export async function setZoom(amount = wantedZoom) {
  wantedZoom = amount;
  const track = stream && stream.getVideoTracks()[0]; if (!track) return;
  let shown;
  if (ownZoom) {
    const {min} = ownZoom, top = Math.min(ownZoom.max, Math.max(min * 5, min + 1)), zoom = min * Math.pow(top / min, amount);
    camera.crop = 1; shown = zoom / (min >= 50 ? 100 : 1);                  // some devices count in percent
    try { await track.applyConstraints({advanced: [{zoom}]}); } catch { ownZoom = null; return setZoom(); }
  } else shown = camera.crop = Math.pow(4, amount);
  shownZoom = shown.toFixed(1) + 'x'; changed();
}

async function open(id) {
  // the full 4:3 picture: 16:9 video is cut from it, which looks zoomed in
  const want = {...(id ? {deviceId: {exact: id}} : {facingMode: {ideal: 'environment'}}), width: {ideal: 1600}, height: {ideal: 1200}, aspectRatio: {ideal: 4 / 3}};
  try { return await navigator.mediaDevices.getUserMedia({audio: false, video: {...want, zoom: true}}); }
  catch (e) { if (e.name !== 'TypeError' && e.name !== 'OverconstrainedError') throw e; return navigator.mediaDevices.getUserMedia({audio: false, video: want}); }
}

async function start(id) {
  if (allowed.camera === 'unavailable') return say(notInApp('camera'));
  if (!navigator.mediaDevices?.getUserMedia) return say('This browser cannot use the camera here.');
  if (mustAsk('camera')) {
    session.set('cam', true);          // allowing this reloads the page; carry on afterwards
    await askHost('camera');
    if (allowed.camera === 'unavailable') return say(notInApp('camera'));
    if (allowed.camera === 'denied') return say("The camera is blocked for this page. Turn it on in the page's Permissions menu.");
  }
  try {
    const opened = await open(id);
    stop(); stream = opened;
    const track = opened.getVideoTracks()[0], facing = track.getSettings().facingMode;
    camera.mirrored = facing ? facing === 'user' : !isPhone;
    track.onended = () => { if (stream === opened) stop(); };
    video.srcObject = opened; await video.play().catch(() => { });
    try { const zoom = track.getCapabilities().zoom; ownZoom = zoom && zoom.max > zoom.min ? zoom : null; } catch { ownZoom = null; }
    camera.live = true; setZoom();
    try {
      lenses = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && !/front|user|facetime/i.test(d.label));
      lens = Math.max(0, lenses.findIndex(d => d.deviceId === track.getSettings().deviceId));
    } catch { }
    session.set('cam', false); say(''); changed();
  } catch (e) {
    say(e.name === 'NotFoundError' ? 'No camera was found.' : isEmbedded && isPhone ? notInApp('camera') : 'Camera access was declined.');
  }
}

export const toggleCamera = () => stream ? stop() : start();
export function nextLens() {
  const next = lenses[(lens + 1) % lenses.length];
  endStream(); if (next) start(next.deviceId);
}

export async function initCamera() {
  addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && stream) video.play().catch(() => { }); });
  await permissionsReady;
  if (session.get('cam') && allowed.camera === 'granted') start();
  session.set('cam', false);
}
