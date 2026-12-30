// A cold clear day. Most of each iceberg is low down, where the liquid usually is, as with real ones.
export function icebergs({x, w, h, m, random, fade, glow, land}) {
  x.fillStyle = fade(0, h * .75, '#a9d8f2', '#cfeaf8', '#eaf6fb', '#fdf1ea'); x.fillRect(0, 0, w, h);
  glow(w * .78, h * .16, m * .5, [255, 255, 255, .95]); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(w * .78, h * .16, m * .06, 0, 7); x.fill();
  const jagged = (tall, long, from) => a => { const t = a * long + from, k = Math.floor(t), top = n => Math.abs(Math.sin(n * 12.9898) * 43758.5453 % 1) * (n % 2 ? .35 : 1); return tall * (top(k) + (top(k + 1) - top(k)) * (t - k)); };
  land(h * .5, '#d3def3', jagged(.17, 6, 3)); land(h * .54, '#c3d6ef', jagged(.1, 8, 20));

  const shape = (points, fill) => { x.fillStyle = fill; x.beginPath(); points.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fill(); };
  function berg(a, size) {                         // a: middle. Lit from the right, and cut into flat faces
    const y = h * .52, s = m * size, deep = Math.min(h * .4, s * 1.5), p = (c, d) => [a + c * s, y + (d < 0 ? d * s : d * deep)];
    shape([p(-.62, .06), p(-.42, -.3), p(-.2, -.42), p(-.04, -.78), p(.16, -.6), p(.3, -.24), p(.5, -.14), p(.64, .06), p(.74, .3), p(.46, .72), p(.1, 1), p(-.3, .8), p(-.7, .36)], '#f7fdff');
    shape([p(-.62, .06), p(-.42, -.3), p(-.2, -.42), p(-.04, -.78), p(-.12, -.2), p(-.02, .06)], '#cfe8f7');
    shape([p(.3, -.24), p(.5, -.14), p(.64, .06), p(.34, .06)], '#e2f3fb');
    shape([p(-.62, .06), p(-.02, .06), p(-.1, .5), p(.1, 1), p(-.3, .8), p(-.7, .36)], '#a9d6ef');
    shape([p(-.02, .06), p(.34, .06), p(.3, .46), p(.1, 1), p(-.1, .5)], '#c9e8f7');
    shape([p(.34, .06), p(.64, .06), p(.74, .3), p(.46, .72), p(.1, 1), p(.3, .46)], '#ddf2fb');
  }
  const wide = w / m;
  berg(w * .84, .24); if (wide > 1.3) { berg(w * .5, .2); berg(w * .06, .22); }
  berg(w * .3, .46);
  land(h * .93, fade(h * .88, h, '#ffffff', '#dcebf6'), a => .02 * Math.sin(a * 4 + 1) + .01 * Math.sin(a * 9));
}
