// A big moon, stars, and hills asleep
export function night({x, w, h, m, random, fade, glow, land}) {
  x.fillStyle = fade(0, h * .7, '#1b2358', '#2f3a80', '#5359a6', '#8a86c9'); x.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) {                  // more of them, and brighter, higher up
    const a = random() * w, up = random(), b = up * up * h * .62, r = m * (.0016 + random() ** 4 * .004);
    x.fillStyle = `rgb(255 250 226 / ${(.95 - up * .7) * (.5 + random() * .5)})`; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill();
  }
  const a = w * .7, b = h * .2, r = m * .13;
  glow(a, b, m * .5, [214, 220, 255, .6]);
  x.fillStyle = '#fff6d6'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill();
  x.fillStyle = '#efe0b4'; for (const [c, d, s] of [[-.35, -.3, .24], [.32, .1, .3], [-.25, .42, .17], [.2, -.55, .12], [-.62, .12, .1]]) { x.beginPath(); x.arc(a + c * r, b + d * r, s * r, 0, 7); x.fill(); }

  const hill = (tall, long, from) => a => tall * (Math.sin(a * long + from) + .4 * Math.sin(a * long * 2.1 + from * 2));
  land(h * .6, '#7f7dc4', hill(.05, 3.6, 2)); land(h * .7, '#7072ba', hill(.05, 2.9, 5)); land(h * .82, '#6167b0', hill(.045, 3.9, 1)); land(h * .93, '#535aa3', hill(.03, 3.1, 3));
}
