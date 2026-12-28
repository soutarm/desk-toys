// The paint box: every toy is built from these, so they all look like the same glossy moulded plastic.
// Call paintOn first. After that, one unit is `unit` pixels and y points up.
export let x, unit;
export function paintOn(context, pixelsPerUnit) { x = context; unit = pixelsPerUnit; }

export const P = f => { const p = new Path2D(); f(p); return p; };
export const box = (a, b, w, h, q = .3) => P(p => p.roundRect(a, b, w, h, q)), ball = (a, b, q) => P(p => p.arc(a, b, q, 0, 7));
// one plastic part: flat colour, light caught along its top edge, shade rolling in underneath
export const part = (color, path, soft = 1) => {
  x.save(); x.fillStyle = color; x.fill(path); x.clip(path);
  const ring = new Path2D(); ring.addPath(path); ring.rect(-1800 / unit, -1800 / unit, 3600 / unit, 3600 / unit);
  for (const [col, dx, dy, blur] of [['rgba(10,12,45,.5)', -4, -11, 20], ['rgba(10,12,45,.3)', -1, -3, 3], ['rgba(255,255,255,.6)', 3, 8, 14], ['rgba(255,255,255,.7)', 1, 3, 2]]) {
    x.save(); x.shadowColor = col; x.shadowBlur = blur * soft; x.shadowOffsetX = 4000 + dx * soft; x.shadowOffsetY = dy * soft;
    x.translate(-4000 / unit, 0); x.fillStyle = '#000'; x.fill(ring, 'evenodd'); x.restore();
  }
  x.restore();
};
export const flat = (color, path) => { x.fillStyle = color; x.fill(path); };
export const shine = (a, b, w, h, turn = 0, k = .8) => { x.save(); x.translate(a, b); x.rotate(turn); x.shadowColor = '#fff'; x.shadowBlur = 5; x.fillStyle = `rgba(255,255,255,${k})`; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, h / 2); x.fill(); x.restore(); };
export const inside = (path, f) => { x.save(); x.clip(path); f(); x.restore(); };
export const line = (color, w, path) => { x.strokeStyle = color; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.stroke(path); };
// a raised rib or pressed line in the same plastic: shade below, light above
export const rib = (path, w = .2) => { x.save(); x.translate(0, -w * .55); line('rgba(10,12,45,.34)', w, path); x.restore(); line('rgba(255,255,255,.42)', w * .7, path); };
export const cut = (a, b, c2, d) => P(p => { p.moveTo(a, b); p.lineTo(c2, d); });

// a peg figure: one-piece body, ball head, cap
export const man = (a, b, shirt, cap) => {
  part(shirt, P(p => { p.moveTo(a - 1.5, b); p.lineTo(a - 1.25, b + 2.2); p.bezierCurveTo(a - 1.1, b + 3.5, a + 1.1, b + 3.5, a + 1.25, b + 2.2); p.lineTo(a + 1.5, b); p.closePath(); }), 1);
  part('#f7c08a', ball(a, b + 4.2, 1.35), 1);
  part(cap, P(p => { p.moveTo(a - 1.45, b + 4.55); p.bezierCurveTo(a - 1.4, b + 6.4, a + 1.4, b + 6.4, a + 1.45, b + 4.75); p.lineTo(a + 2.3, b + 4.6); p.lineTo(a + 2.25, b + 4.2); p.closePath(); }), .8);
  flat('#101426', ball(a + .65, b + 3.95, .2));
};
export const arm = (shirt, x0, y0, x1, y1) => { line(shirt, .95, cut(x0, y0, x1, y1)); line('rgba(255,255,255,.35)', .22, cut(x0, y0 + .2, x1, y1 + .2)); part('#f7c08a', ball(x1, y1, .52), .5); };
