// Keeps the page the right way up for whoever is holding the phone, even when the phone's own auto rotate is off.
// It feels which side of the phone is up, and turns the page by whatever the phone has not already done itself. css/turn.css does the turning.
// The desk and every toy have the same copy of this. A plain script, so that the page is already the right way up when it first shows.
(() => {
  const WAITS = {learning: .9, alone: .5, shared: 2};      // seconds held a new way before turning. shared: where the phone turns the page too, so let it go first
  const LEANS = Math.cos(33 * Math.PI / 180);              // how squarely a side has to be up
  const root = document.documentElement, isApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const handheld = matchMedia('(pointer:coarse)').matches, needsAsking = typeof window.DeviceMotionEvent?.requestPermission === 'function';
  const read = (shelf, key) => { try { return window[shelf].getItem(key); } catch { return null; } }, write = (shelf, key, value) => { try { window[shelf].setItem(key, value); } catch { } };
  const screenSide = () => (((screen.orientation ? screen.orientation.angle : window.orientation) || 0) % 360 + 360) % 360;
  const wanted = () => handheld && read('localStorage', 'desk-turn') !== '0';

  let on = wanted(), heard = false;
  let side = screenSide(), next = side, held = 0, wait = read('sessionStorage', 'desk-waits') || 'learning';       // side: degrees the phone is turned, anticlockwise
  let x = 0, y = 0, last = 0, pulled = -1e4;
  const fingers = new Set();

  function show(fades) {
    const turn = on ? (side - screenSide() + 360) % 360 : 0; if (turn === +(root.dataset.turn || 0)) return;
    if (turn) root.dataset.turn = turn; else delete root.dataset.turn;
    // a page that redraws itself on the spot has nothing to hide, and says so
    if (fades && dispatchEvent(new Event('desk-turn', {cancelable: true}))) document.body?.animate?.([{opacity: 0}, {opacity: 1}], 220);
  }
  const learn = what => { wait = what; write('sessionStorage', 'desk-waits', what); };

  // up: which way is up, in the phone's own directions (x right, y to its top), in g. time: seconds
  function feel(upX, upY, upZ, time) {
    const dt = Math.min(.1, Math.max(0, time - last)), calm = Math.abs(Math.hypot(upX, upY, upZ) - 1) < .4; last = time; heard = true;
    x += (upX - x) * Math.min(1, dt * 7); y += (upY - y) * Math.min(1, dt * 7);
    const size = Math.hypot(x, y); if (!on || size < .5 || !calm || fingers.size || document.activeElement?.matches('input[type=text]')) { held = 0; return; }       // lying flat, being shaken, played with or typed on: leave it be
    const up = y > size * LEANS ? 0 : x > size * LEANS ? 90 : x < -size * LEANS ? 270 : -1;                   // never upside down
    if (up < 0 || up === side) { next = side; held = 0; return; }
    if (up !== next) { next = up; held = 0; }
    held += dt; if (held < WAITS[wait]) return;
    side = up; held = 0; if (wait === 'learning' && up !== screenSide()) learn('alone'); write('sessionStorage', 'desk-side', side); show(true);
  }

  if (handheld) {
    const before = read('sessionStorage', 'desk-side'); if (before !== null && wait !== 'shared') side = next = +before;       // as the last page had it
    show();
    const turned = () => {                                 // the phone has turned the page itself, so it knows best
      const now = screenSide(); learn('shared'); side = next = now; held = 0; write('sessionStorage', 'desk-side', side); show();
    };
    if (screen.orientation?.addEventListener) screen.orientation.addEventListener('change', turned); else addEventListener('orientationchange', turned);
    addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') fingers.add(e.pointerId); }, true);
    for (const end of ['pointerup', 'pointercancel']) addEventListener(end, e => fingers.delete(e.pointerId), true);
    addEventListener('devicemotion', e => {
      const a = e.accelerationIncludingGravity; if (!a || a.x == null || a.y == null) return;
      const s = (isApple ? -1 : 1) / 9.81; pulled = performance.now(); feel(a.x * s, a.y * s, (a.z || 0) * s, pulled / 1000);                // iOS reports it the other way round
    });
    addEventListener('deviceorientation', e => {           // on its own where there is no motion
      if (e.beta == null || e.gamma == null || performance.now() - pulled < 500) return;
      const b = e.beta * Math.PI / 180, c = e.gamma * Math.PI / 180; feel(-Math.cos(b) * Math.sin(c), Math.sin(b), Math.cos(b) * Math.cos(c), performance.now() / 1000);
    });
    if (needsAsking && isApple && on) DeviceMotionEvent.requestPermission().catch(() => { });       // only works if it was already allowed
  }
  // Browsers only let a finger drag a slider from side to side on the glass, so on a turned page they need a hand
  const sliderAt = e => +(root.dataset.turn || 0) % 180 && e.target.type === 'range' && !e.target.disabled ? e.target : null, THUMB = 26;
  addEventListener('touchstart', e => { if (sliderAt(e)) e.preventDefault(); }, {passive: false});
  addEventListener('pointerdown', e => {
    const slider = sliderAt(e); if (!slider || e.pointerType === 'mouse') return;
    const slide = ({clientY, pointerId}) => {
      if (pointerId !== e.pointerId) return;
      const {top, bottom, height} = slider.getBoundingClientRect(), along = root.dataset.turn === '90' ? clientY - top : bottom - clientY, share = Math.min(1, Math.max(0, (along - THUMB / 2) / (height - THUMB))), was = slider.value;
      slider.value = +slider.min + share * (slider.max - slider.min); if (slider.value !== was) slider.dispatchEvent(new Event('input', {bubbles: true}));
    };
    const end = ({pointerId}) => { if (pointerId === e.pointerId) for (const [kind, call] of [['pointermove', slide], ['pointerup', end], ['pointercancel', end]]) slider.removeEventListener(kind, call); };
    slider.setPointerCapture(e.pointerId); slider.addEventListener('pointermove', slide); slider.addEventListener('pointerup', end); slider.addEventListener('pointercancel', end); slide(e);
  });
  addEventListener('pageshow', e => {                      // a page brought back as it was left
    if (!e.persisted) return;
    on = wanted(); side = next = +(read('sessionStorage', 'desk-side') ?? screenSide()); held = 0; fingers.clear(); show();
  });

  window.deskTurn = {
    possible: handheld && !!window.DeviceMotionEvent,
    get on() { return on && (!needsAsking || heard); },
    get turn() { return +(root.dataset.turn || 0); },
    get details() { return {heard, side, screen: screenSide(), x, y}; },
    // Call from inside a tap, because browsers that have to ask only ask then. Some refuse and send readings all the same, so judge by what arrives.
    async set(want) {                                      // false if there are no readings
      const asked = want && needsAsking && !heard ? DeviceMotionEvent.requestPermission().catch(() => 'refused') : null;
      on = handheld && want; write('localStorage', 'desk-turn', want ? 1 : 0); show(true);
      if (want && !heard) { await asked; await new Promise(done => setTimeout(done, 700)); }
      return !want || heard;
    }
  };
})();
