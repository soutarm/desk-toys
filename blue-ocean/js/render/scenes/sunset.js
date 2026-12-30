// A low sun, long thin clouds and hills behind hills
export function sunset({x, w, h, m, fade, glow, land}) {
  x.fillStyle = fade(0, h * .62, '#8f9fdc', '#bda7de', '#eeb0c4', '#ffc7a6', '#ffe0a8'); x.fillRect(0, 0, w, h);
  const a = w * .5, b = h * .4;
  glow(a, b, m * .75, [255, 236, 170, .9]);
  for (const [r, color] of [[.17, '#ffe08a'], [.15, '#fff0b8']]) { x.fillStyle = color; x.beginPath(); x.arc(a, b, m * r, 0, 7); x.fill(); }

  const cloud = (left, y, long, color) => {       // rounded bars, one above another
    x.fillStyle = color;
    for (const [from, up, share] of [[0, 0, 1], [.16, -.026, .55], [.3, .026, .6]]) { x.beginPath(); x.roundRect(w * left + m * long * from, h * y + m * up, m * long * share, m * .03, m * .015); x.fill(); }
  };
  cloud(.06, .13, .5, '#fff1f0b0'); cloud(.62, .2, .42, '#ffe6e2b8'); cloud(-.08, .29, .36, '#ffe9d8b8'); cloud(.56, .43, .4, '#fff3dcd0');
  if (w > h) { cloud(.36, .09, .4, '#fff1f0a0'); cloud(.86, .33, .5, '#ffe9d8b0'); }

  const hill = (tall, long, from) => a => tall * (Math.sin(a * long + from) + .45 * Math.sin(a * long * 2.3 + from * 3));
  land(h * .56, '#e9a9b8', hill(.045, 4.2, 1)); land(h * .65, '#cf93bd', hill(.05, 3.1, 4)); land(h * .76, '#ad82c0', hill(.045, 3.7, 2.2)); land(h * .89, '#8c74bb', hill(.04, 2.9, .4));
}
