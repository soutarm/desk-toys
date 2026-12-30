// Nothing to look at but soft light, so that the liquid is all there is
export function calm({x, w, h, m, fade, glow}) {
  x.fillStyle = fade(0, h, '#dbe8f0', '#e9f0f2', '#f4f1ea', '#f8efe2'); x.fillRect(0, 0, w, h);
  glow(w * .5, h * .3, Math.max(w, h) * .7, [255, 255, 255, .55]);
}
