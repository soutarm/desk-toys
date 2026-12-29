// The room at night: the same wall and desk as the landing page. Painted as it looks by daylight; the shader turns the lights off
// and lets the lamp colour it.
const LARGEST = 4096;             // pixels along the longer side

// Where the things on the wall go. Only a wide window has room for them beside the lamp.
function wallThings({wide, middle, desk, scale}) {
  const unit = desk / 260, room = middle - scale * 42;       // room: space on each side of the lamp
  if (!wide || room < 150 * unit) return null;
  return {unit, window: [middle + scale * 42 + room * .46 - 70 * unit, desk * .13], shelf: [room * .5 - 75 * unit, desk * .56]};
}

export function paintRoom(w, h, sharp, place) {
  const shrink = Math.min(1, LARGEST / Math.max(w, h)), k = sharp * shrink;
  const canvas = Object.assign(document.createElement('canvas'), {width: Math.round(w * shrink), height: Math.round(h * shrink)});
  const x = canvas.getContext('2d'); x.scale(k, k);
  const W = canvas.width / k, H = canvas.height / k, {desk, wide} = place, u = Math.min(W, H) / 390;
  const box = (color, a, b, c, d, r = 0) => { x.fillStyle = color; x.beginPath(); x.roundRect(a, b, c, d, r); x.fill(); };
  const shape = (color, path) => { x.fillStyle = color; x.fill(new Path2D(path)); };

  box('#7fdcc0', 0, 0, W, H);
  x.fillStyle = '#6bcfb1';
  for (let a = W / 2 % (112 * u), i = 0; a < W + 9; a += 112 * u, i++) for (let b = 40 * u; b < desk; b += 112 * u) { x.beginPath(); x.arc(a, b, 6 * u, 0, 7); x.fill(); }
  const things = wallThings(place);
  if (things) {
    const {unit, window: [a, b], shelf: [c, d]} = things;
    x.save(); x.translate(a, b); x.scale(unit, unit); box('#ffffff', 0, 0, 140, 156, 16); box('#e6f6f0', -10, 148, 160, 16, 8); x.restore();
    x.save(); x.translate(c, d); x.scale(unit, unit);
    box('#ff7a45', 0, 70, 150, 15, 5); shape('#d9572a', 'M20 85h14v18zM116 85h14l-14 18z');
    box('#f0447c', 10, 8, 20, 62, 4); box('#ffc2d6', 10, 20, 20, 8); box('#2f6bea', 32, 0, 16, 70, 4); box('#bcd4ff', 32, 50, 16, 7);
    x.save(); x.translate(63, 70); x.rotate(.16); box('#ffd93b', -11, -56, 22, 56, 4); x.restore();
    shape('#1f9d63', 'M114 44C94 40 90 20 94 8c16 4 22 20 20 36z'); shape('#2bbd78', 'M114 44c18-6 24-22 20-38c-16 4-24 20-20 38z'); shape('#157a4b', 'M114 46c-8-20-6-40 2-52c10 14 10 34-2 52z'); shape('#ffffff', 'M94 44h40l-6 26h-28z');
    x.restore();
  }

  // the desk, seen a little from above
  const deep = H - desk;
  box('#ffb84d', 0, desk, W, deep); box('#ffd38a', 0, desk, W, Math.max(3, deep * .07));
  x.strokeStyle = '#f0a236'; x.lineWidth = 3 * u; x.lineCap = 'round';
  for (const [a, b, l] of [[.04, .5, .13], [.3, .82, .16], [.7, .62, .1], [.84, .36, .12], [.6, .9, .1]]) { x.beginPath(); x.moveTo(a * W, desk + deep * b); x.lineTo((a + l) * W, desk + deep * b); x.stroke(); }
  // a mug, for company
  const m = wide ? desk / 330 : u * .82, mx = wide ? place.middle + place.scale * 42 + 26 * m : W - 74 * m, foot = desk + deep * (wide ? .42 : .3);
  if (mx + 70 * m < W + 2) {
    x.save(); x.translate(mx, foot - 64 * m); x.scale(m, m);
    x.strokeStyle = '#f0447c'; x.lineWidth = 9; x.beginPath(); x.arc(46, 29, 14, -1.5, 1.5); x.stroke();
    box('#f0447c', 0, 0, 48, 64, [2, 2, 12, 12]); box('#ff86ad', 6, 6, 7, 44, 3.5); x.restore();
  }
  return canvas;
}

// What can be seen through the window. It keeps its own light, so it is painted with the lamp instead of the room.
export function paintNightSky(x, place) {
  const things = wallThings(place); if (!things) return;
  const {unit, window: [a, b]} = things;
  x.save(); x.translate(a, b); x.scale(unit, unit);
  x.beginPath(); x.roundRect(11, 11, 118, 134, 8); x.clip();
  const sky = x.createLinearGradient(0, 11, 0, 145); sky.addColorStop(0, '#141c4d'); sky.addColorStop(1, '#3a3f8f'); x.fillStyle = sky; x.fillRect(11, 11, 118, 134);
  x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(98, 42, 16, 0, 7); x.fill(); x.fillStyle = '#1a2256'; x.beginPath(); x.arc(91, 38, 14, 0, 7); x.fill();
  x.fillStyle = '#ffffff'; for (const [c, d, r] of [[30, 30, 1.6], [48, 52, 1.2], [24, 66, 1.3], [84, 74, 1.4], [112, 92, 1.2], [44, 96, 1.5], [60, 26, 1]]) { x.beginPath(); x.arc(c, d, r, 0, 7); x.fill(); }
  x.fillStyle = '#1b3a4b'; x.fill(new Path2D('M11 122c30-22 52-14 70-4c18-10 34-10 48-2v40H11z'));
  x.fillStyle = '#a9b3cf'; x.fillRect(65, 11, 10, 134); x.fillRect(11, 72, 118, 10);
  x.restore();
}
