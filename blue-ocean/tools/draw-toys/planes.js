// Planes, facing right. The banner hooks on at the tail.
import {P, box, ball, part, flat, shine, inside, rib, cut, man} from './plastic.js';

const wheel = (a, b) => { part('#3d4450', box(a - .25, b, .5, 2, .2), .5); part('#3d4450', ball(a, b - .2, 1), .7); part('#d7dde6', ball(a, b - .2, .38), .3); };
const wing = (color, a, b, w, h, t = .05) => part(color, P(p => p.ellipse(a, b, w, h, t, 0, 7)), .9);

export const planes = {
  'red-plane'() {
    part('#d92a20', P(p => { p.moveTo(-6.9, .6); p.lineTo(-8, 4.2); p.quadraticCurveTo(-8, 4.8, -7.3, 4.7); p.quadraticCurveTo(-5.6, 4.3, -4.2, 1.2); p.closePath(); }), 1);
    man(.1, -.6, '#2563d9', '#8a5a2b'); wheel(1.8, -3.3);
    const body = P(p => { p.moveTo(5.6, 2); p.bezierCurveTo(6.4, 1.4, 6.4, -1.2, 5.5, -1.8); p.bezierCurveTo(2, -2.7, -2, -2, -7.6, .4); p.quadraticCurveTo(-8.2, 1, -7.4, 1.6); p.bezierCurveTo(-4, 1.7, -2.4, 1.6, -1.3, 1.7); p.lineTo(1.6, 1.7); p.quadraticCurveTo(3.8, 2.6, 5.6, 2); });
    part('#f0382c', body, 1.7); inside(body, () => { rib(cut(-8, .2, 7, .2), .26); flat('#ffffff', box(-3.9, -3, .8, 6, 0)); });
    part('#ffc91f', P(p => { p.moveTo(4.6, 2.2); p.quadraticCurveTo(6.6, 2, 6.7, .1); p.quadraticCurveTo(6.6, -1.8, 4.6, -2); p.closePath(); }), 1);
    wing('#d92a20', .6, -.9, 3.1, .85); wing('#d92a20', -6.7, 1.2, 1.5, .42, 0);
    part('#3d4450', ball(6.9, .1, .55), .5); shine(3.1, 1.25, 1.5, .34, .12);
  },
  biplane() {
    part('#1f5fd6', P(p => { p.moveTo(-6.6, .6); p.lineTo(-7.9, 3.4); p.quadraticCurveTo(-7.9, 4.6, -6.6, 4.4); p.quadraticCurveTo(-5.2, 4, -4.2, 1.2); p.closePath(); }), 1);
    man(-2.3, -.5, '#f0382c', '#3d4450'); wheel(2.4, -3.3);
    for (const a of [.4, 3.6]) part('#e9edf4', box(a, -1.4, .42, 6, .15), .5);
    const body = P(p => { p.moveTo(5.8, 1.9); p.quadraticCurveTo(6.6, .1, 5.8, -1.7); p.bezierCurveTo(2, -2.5, -2, -1.8, -7.4, .4); p.quadraticCurveTo(-8.1, 1, -7.3, 1.6); p.lineTo(-3.6, 1.7); p.lineTo(-.9, 1.7); p.quadraticCurveTo(3, 2.3, 5.8, 1.9); });
    part('#ffc91f', body, 1.7); inside(body, () => rib(cut(-8, .2, 7, .2), .26));
    wing('#1f5fd6', 2.1, -1.2, 3.2, .75); part('#1f5fd6', box(-1.3, 4.1, 6.8, 1.25, .6), 1); wing('#1f5fd6', -6.6, 1.2, 1.5, .42, 0);
    part('#e9edf4', box(5.5, -1.5, .9, 3.2, .4), .7); part('#3d4450', ball(6.7, .1, .55), .5); shine(2, 4.95, 2.6, .3, 0, .75);
  },
  jet() {
    part('#1f7fe0', P(p => { p.moveTo(-6.6, 1); p.lineTo(-8.1, 5); p.quadraticCurveTo(-8, 5.6, -7.3, 5.5); p.lineTo(-6.2, 5.4); p.quadraticCurveTo(-5.4, 3.4, -3.4, 1.4); p.closePath(); }), 1);
    const body = P(p => { p.moveTo(7.9, -.2); p.bezierCurveTo(7.4, 1.4, 6, 2, 4.4, 2); p.lineTo(-4.6, 2); p.quadraticCurveTo(-7, 1.9, -8, 1.3); p.quadraticCurveTo(-8.3, .9, -7.6, .6); p.bezierCurveTo(-5.4, -.8, -4, -1.7, -2, -1.7); p.lineTo(5, -1.7); p.bezierCurveTo(7, -1.7, 7.8, -1.1, 7.9, -.2); });
    part('#f7f9fc', body, 1.7); inside(body, () => { flat('#1f7fe0', P(p => { p.moveTo(-9, .1); p.lineTo(9, -.7); p.lineTo(9, -1.3); p.lineTo(-9, -.5); p.closePath(); })); });
    for (let a = -4.4; a < 4.4; a += 1.45) flat('#2d5ea8', box(a, .55, .72, .78, .3)); flat('#2d5ea8', P(p => { p.moveTo(5.2, 1.5); p.lineTo(6.5, 1.1); p.lineTo(7, .4); p.lineTo(5.2, .5); p.closePath(); }));
    part('#8d9bb0', box(-1.6, -3.1, 3.3, 1.5, .7), .9); flat('#3d4450', P(p => p.ellipse(1.5, -2.35, .28, .55, 0, 0, 7)));
    part('#d5dce8', P(p => { p.moveTo(2.6, -.5); p.lineTo(-3.4, -2.9); p.quadraticCurveTo(-4.6, -3.1, -4.4, -2.5); p.lineTo(-1.2, -.5); p.closePath(); }), .9); wing('#1f7fe0', -6.7, 1.4, 1.5, .42, 0);
    shine(1.6, 1.62, 3.4, .28, 0, .95);
  },
  seaplane() {
    part('#ff7a14', P(p => { p.moveTo(-6.6, .8); p.lineTo(-7.8, 4); p.quadraticCurveTo(-7.8, 4.7, -7, 4.6); p.quadraticCurveTo(-5.2, 4.2, -3.8, 1.5); p.closePath(); }), 1);
    for (const a of [-1.2, 2.6]) part('#59606e', box(a, -3.6, .45, 2.6, .15), .5);
    part('#ffffff', P(p => { p.moveTo(-4.8, -3); p.lineTo(5.4, -3); p.quadraticCurveTo(6.6, -3, 6, -3.7); p.quadraticCurveTo(5, -4.9, 3.4, -4.9); p.lineTo(-3.2, -4.9); p.quadraticCurveTo(-4.8, -4.6, -4.8, -3); }), 1.1);
    const body = P(p => { p.moveTo(5.6, 1.9); p.quadraticCurveTo(6.5, .5, 5.6, -1); p.bezierCurveTo(2.4, -1.9, -2, -1.4, -7.4, .6); p.quadraticCurveTo(-8.1, 1.1, -7.3, 1.7); p.bezierCurveTo(-5, 1.8, -3.4, 2.2, -2.4, 3.7); p.lineTo(2, 3.7); p.quadraticCurveTo(3.2, 2.2, 5.6, 1.9); });
    part('#ff7a14', body, 1.7); inside(body, () => { flat('#ffffff', P(p => { p.moveTo(-9, .9); p.lineTo(7, .1); p.lineTo(7, -.6); p.lineTo(-9, .2); p.closePath(); })); });
    for (const [a, w] of [[-1.7, 1.5], [.2, 1.7]]) flat('#2d6fc0', box(a, 1.5, w, 1.6, .35)); flat('#a9defc', box(.4, 2.5, .8, .35, .15));
    part('#ff7a14', box(-3, 3.5, 6.4, 1, .5), .9); wing('#ff7a14', -6.6, 1.3, 1.5, .42, 0);
    part('#3d4450', ball(6.5, .5, .55), .5); shine(.2, 4.2, 2.6, .24, 0, .75);
  }
};

export function propeller() {
  part('#59606e', box(-.09, -1.1, .18, 2.2, .09), .6);
}
