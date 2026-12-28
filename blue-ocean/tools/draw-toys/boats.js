// Boats, bow to the right. Each is two or three solid mouldings snapped together. 0,0 is on the waterline amidships.
import {x, unit, paintOn, P, box, ball, part, flat, shine, inside, line, rib, cut, man, arm} from './plastic.js';

export const boats = {
  titanic() {
    part('#8a5a2b', box(-6.55, 1.5, .4, 5.8, .2), .5); part('#8a5a2b', box(6, 1.5, .4, 6, .2), .5);
    for (const a of [-4.3, -1.7, .9, 3.5]) {
      const tube = (b, t, w = .72) => P(p => { const at = y => a - (y - 3) * .1; p.moveTo(at(b) - w, b); p.lineTo(at(t) - w, t); p.lineTo(at(t) + w, t); p.lineTo(at(b) + w, b); p.closePath(); });
      part('#f3a93c', tube(2.6, 7.6), .9); part('#23262e', tube(6.5, 7.7, .78), .7);
    }
    part('#ffffff', box(-5.3, 2.5, 10.2, 1.5, .35), .9); part('#ffffff', box(-6.2, 1.4, 12.2, 1.5, .35), .9);
    const hull = P(p => { p.moveTo(-8.1, 2.1); p.quadraticCurveTo(0, 1.5, 8.3, 2.5); p.lineTo(7.7, -1.2); p.quadraticCurveTo(7.6, -2.2, 6.8, -2.2); p.lineTo(-6, -2.2); p.bezierCurveTo(-7, -2.2, -7, -.6, -8.1, 2.1); });
    part('#2b2f3a', hull, 1.6);
    inside(hull, () => { flat('#d8352a', box(-9, -2.6, 18, 1.35, 0)); rib(cut(-9, -1.2, 9, -1.2), .22); line('#ffd34d', .26, P(p => { p.moveTo(-8.4, 1.35); p.quadraticCurveTo(0, .8, 8.6, 1.75); })); });
    for (let a = -5.5; a < 7; a += 2) flat('#ffeeb0', ball(a, .1, .3));
    shine(-3.4, -.55, 2.4, .3, 0, .6);
  },
  'row-boat'() {
    man(-1.4, .8, '#f03a2e', '#2563d9');
    const hull = P(p => { p.moveTo(-7.3, 2.3); p.quadraticCurveTo(0, 1, 7.6, 2.7); p.bezierCurveTo(7.2, .2, 6, -2.2, 3.6, -2.2); p.lineTo(-3.8, -2.2); p.bezierCurveTo(-6, -2.2, -7, 0, -7.3, 2.3); });
    part('#1fa653', hull, 1.8);
    inside(hull, () => rib(P(p => { p.moveTo(-8, 1.1); p.quadraticCurveTo(0, -.2, 8, 1.5); }), .32));
    shine(-3.4, -.35, 2.2, .42, -.03);
    x.save(); x.translate(0, 1.2); x.rotate(-.9); part('#ffc91f', box(-4, -.35, 7, .7, .35), .7); part('#ffc91f', box(2.6, -.85, 3, 1.7, .7), .9); x.restore();
    arm('#f03a2e', -1.2, 3.1, -.9, 2.4);
  },
  yacht() {
    part('#f03a2e', P(p => { p.moveTo(-.1, 11.4); p.quadraticCurveTo(-.5, 11.8, -.8, 11); p.quadraticCurveTo(-2, 6.4, -5.2, 3.4); p.quadraticCurveTo(-5.5, 2.8, -4.8, 2.8); p.lineTo(5.6, 2.8); p.quadraticCurveTo(6.4, 2.9, 5.9, 3.5); p.quadraticCurveTo(2.4, 6.8, .5, 11); p.quadraticCurveTo(.2, 11.7, -.1, 11.4); }), 1.8);
    rib(cut(-.1, 10.6, -.1, 3), .42); shine(1.7, 6.6, .4, 1.9, .42);
    part('#d9dfe8', box(-.65, 1, 1.1, 2.3, .2), .8);
    const hull = P(p => { p.moveTo(-6.9, 2); p.lineTo(7.4, 2.2); p.quadraticCurveTo(8.2, 2.1, 7.7, 1.4); p.bezierCurveTo(6.4, -.6, 5, -1.9, 2.9, -1.9); p.lineTo(2.2, -3.1); p.quadraticCurveTo(1.2, -3.6, .2, -3.1); p.lineTo(-.4, -1.9); p.lineTo(-4.4, -1.9); p.bezierCurveTo(-6.2, -1.7, -7, .2, -6.9, 2); });
    part('#f6f8fb', hull, 1.6); inside(hull, () => rib(cut(-8, .75, 9, .95), .3));
  },
  battleship() {                             // one grey casting, like a playset piece
    x.scale(.93, .93); x.translate(-.1, -.1); paintOn(x, unit * .93);
    const ship = P(p => { p.moveTo(-8, 1.7); p.lineTo(-7.3, 1.7); p.lineTo(-7.3, 2.6); p.lineTo(-4.2, 2.6); p.lineTo(-4.2, 3.4); p.lineTo(-3.6, 3.4); p.lineTo(-3.6, 6); p.lineTo(-1.8, 6); p.lineTo(-1.8, 4.4); p.lineTo(-1, 4.4); p.lineTo(-1, 7.4); p.lineTo(1.2, 7.4); p.lineTo(1.2, 5.4); p.lineTo(2.2, 5.4); p.lineTo(2.2, 3.4); p.lineTo(3, 3.4); p.lineTo(3, 3); p.lineTo(6.9, 3.5); p.lineTo(7, 2.8); p.lineTo(5.4, 2.5); p.lineTo(5.4, 1.9); p.lineTo(7.8, 2.1); p.quadraticCurveTo(8.6, 2.1, 8.2, 1.3); p.lineTo(6.9, -1.7); p.quadraticCurveTo(6.7, -2.2, 6, -2.2); p.lineTo(-6.2, -2.2); p.bezierCurveTo(-7.6, -2, -8.1, -.2, -8, 1.7); });
    x.lineJoin = 'round'; x.strokeStyle = '#8797a5'; x.lineWidth = .5; x.stroke(ship); part('#8797a5', ship, 1.3);
    inside(ship, () => { rib(cut(-9, 1.35, 9, 1.6), .3); rib(cut(-9, -.9, 9, -.9), .26); });
    shine(-3.6, .5, 2.4, .42);
  },
  tug() {
    part('#ffc91f', box(-4.4, 3.6, 2.7, 3.9, .7), 1.2); part('#ffc91f', box(-5.2, 1, 7.6, 4, .8), 1.4);
    for (const a of [-3.1, .3]) { flat('#b87f00', ball(a, 3.3, .72)); flat('#ffe383', P(p => p.arc(a, 3.3, .72, 3.5, 5.9))); }
    const hull = P(p => { p.moveTo(-7.3, 2.3); p.lineTo(7.4, 2.6); p.quadraticCurveTo(8.2, 2.5, 8, 1.8); p.bezierCurveTo(7.4, -.4, 6.8, -2.4, 4.8, -2.4); p.lineTo(-4.9, -2.4); p.bezierCurveTo(-6.9, -2.2, -7.6, .2, -7.3, 2.3); });
    part('#ee3325', hull, 1.8); inside(hull, () => rib(cut(-9, 1.1, 9, 1.4), .34)); shine(-3.4, .1, 2.4, .46);
  },
  'rubber-ducky'() {
    const y = '#ffd21c';
    const body = P(p => { p.moveTo(-7.2, 4); p.quadraticCurveTo(-7.6, 4.2, -7.5, 3.4); p.bezierCurveTo(-7.4, -.2, -6, -2.6, -3, -2.6); p.lineTo(3, -2.6); p.bezierCurveTo(6.4, -2.6, 7.2, 1.4, 5.2, 3.4); p.lineTo(1.2, 4.2); p.bezierCurveTo(-.4, 1.8, -4.6, 1.4, -7.2, 4); });
    part(y, body, 1.8);
    part('#ff7f11', P(p => { p.moveTo(5, 5.9); p.quadraticCurveTo(6.6, 6, 7.9, 5.4); p.quadraticCurveTo(8.2, 5, 7.4, 4.8); p.quadraticCurveTo(8, 4.4, 7.2, 4.1); p.quadraticCurveTo(6, 3.8, 4.8, 4.2); p.closePath(); }), .8);
    part(y, ball(3, 5.2, 2.85), 1.7);
    rib(P(p => { p.moveTo(-4.6, 1.1); p.bezierCurveTo(-3.8, -1.6, 1, -1.6, 2, .9); p.quadraticCurveTo(.4, .2, -.6, 1.2); }), .34);
    flat('#101426', ball(4.1, 5.9, .55)); flat('#ffffff', ball(3.95, 6.15, .2));
    shine(1.9, 7, 1.3, .45, .5); shine(-4.6, -.2, .5, 1.3, .3, .7);
  },
  'pirate-ship'() {
    part('#5b3216', box(-.3, 1, .7, 11, .3), .7);
    part('#23262e', P(p => { p.moveTo(.4, 12); p.lineTo(3.4, 11.3); p.lineTo(.4, 10.5); p.closePath(); }), .6);
    part('#23262e', P(p => { p.moveTo(-3.6, 9.7); p.quadraticCurveTo(.2, 10.2, 4.2, 9.7); p.quadraticCurveTo(5.8, 7, 4.8, 3.9); p.quadraticCurveTo(.6, 4.8, -3.4, 3.9); p.quadraticCurveTo(-2, 7, -3.6, 9.7); }), 1.5);
    flat('#ffffff', ball(1.3, 7.4, 1.35)); flat('#ffffff', box(.6, 5.4, 1.4, 1.2, .3)); flat('#23262e', ball(.8, 7.4, .38)); flat('#23262e', ball(1.85, 7.4, .38));
    const hull = P(p => { p.moveTo(-7.6, 4.4); p.lineTo(-3.8, 4.2); p.lineTo(-3.4, 2.1); p.lineTo(4, 2.1); p.quadraticCurveTo(6, 2.3, 8, 3.4); p.quadraticCurveTo(8.3, 3, 7.6, 2.2); p.bezierCurveTo(6.8, -.4, 6, -2.4, 4, -2.4); p.lineTo(-4.4, -2.4); p.bezierCurveTo(-6.6, -2.2, -7.4, 1, -7.6, 4.4); });
    part('#a35a25', hull, 1.8);
    inside(hull, () => { rib(P(p => { p.moveTo(-8, 1.5); p.quadraticCurveTo(0, .4, 8, 1.7); }), .32); for (const a of [-3, 0, 3]) { flat('#3b1d0b', box(a - .5, -.9, 1, 1, .2)); } });
    part('#ffc91f', box(-7, 2.3, 1.7, 1.2, .3), .6);
  },
  speedboat() {
    part('#3d4450', box(-7.6, -.6, 1.7, 3, .5), .9);
    man(-1.8, .8, '#ffc91f', '#10a5b8');
    part('#bfeaf5', P(p => { p.moveTo(.2, 1.2); p.lineTo(1.2, 3.9); p.lineTo(1.9, 3.9); p.lineTo(3.4, 1.2); p.closePath(); }), .8);
    const hull = P(p => { p.moveTo(-6.8, 1.6); p.lineTo(-3.9, 1.6); p.lineTo(.4, 1.9); p.bezierCurveTo(4, 2.3, 6.6, 2, 8.2, 1.6); p.bezierCurveTo(6.8, -.6, 5, -1.9, 2.6, -1.9); p.lineTo(-6.4, -1.9); p.quadraticCurveTo(-7, -1.8, -6.8, 1.6); });
    part('#10b3c6', hull, 1.7); inside(hull, () => { rib(P(p => { p.moveTo(-8, .5); p.quadraticCurveTo(2, .5, 9, 1.5); }), .32); }); shine(-3, -.4, 2.4, .42);
  },
  submarine() {
    part('#59606e', P(p => { p.roundRect(-8.2, -2, .7, 4, .3); }), .6);
    part('#d95f00', P(p => { p.moveTo(-7.4, 2.7); p.lineTo(-5.6, 2.4); p.lineTo(-4.4, 0); p.lineTo(-5.6, -2.4); p.lineTo(-7.4, -2.7); p.quadraticCurveTo(-6.4, 0, -7.4, 2.7); }), .9);
    part('#59606e', box(.6, 4, .55, 3, .2), .5); part('#59606e', box(.6, 6.3, 1.9, .8, .3), .5);
    part('#ff8420', box(-1.7, 1.4, 4.2, 3.2, .8), 1.2);
    const hull = P(p => { p.moveTo(-6.8, 0); p.bezierCurveTo(-5.4, 2, -3.6, 2.5, -1.4, 2.5); p.lineTo(4, 2.5); p.bezierCurveTo(6.4, 2.5, 7.6, 1.4, 7.6, 0); p.bezierCurveTo(7.6, -1.5, 6.4, -2.6, 4, -2.6); p.lineTo(-1.4, -2.6); p.bezierCurveTo(-3.6, -2.6, -5.4, -2, -6.8, 0); });
    part('#ff8420', hull, 1.8); inside(hull, () => { rib(cut(-9, -1.3, 9, -1.3), .3); });
    for (const a of [-2.4, .8, 4]) { part('#fff6e6', ball(a, .5, 1.1), .6); flat('#2b6fd0', ball(a, .5, .72)); flat('#a9defc', ball(a - .2, .72, .26)); }
    shine(1, 1.95, 3.2, .34, 0, .8);
  }
};
