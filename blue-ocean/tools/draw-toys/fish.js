// Fish, facing right, about one unit from middle to nose. Each is a single moulding in one colour:
// two halves glued along a seam, and a printed eye.
//   behind: drawn before the body.  marks: pressed or printed on the body.  front: added on top.  eye: x, y, size
import {x, unit, P, ball, part, flat, shine, inside, line, rib, cut, arm} from './plastic.js';
export function drawFish({color, shape, eye: [ex, ey, size], wide, behind, marks, front}) {
  const big = wide ? 2 : 1, body = P(p => { shape(p); p.closePath(); });
  if (behind) behind();
  x.lineJoin = 'round'; x.strokeStyle = color; x.lineWidth = .07 / big; x.stroke(body);      // soft moulded corners
  part(color, body, 1.5 * big);
  inside(body, marks);
  front();
  flat('#ffffff', ball(ex, ey, size)); flat('#101426', ball(ex + .025 / big, ey, size * .56));
}

export const fish = {
  goldfish: {
    color: '#ff7a14', eye: [.5, .16, .145],
    shape: p => { p.moveTo(1, 0); p.bezierCurveTo(.92, .5, .5, .6, .3, .62); p.quadraticCurveTo(0, .95, -.32, .84); p.quadraticCurveTo(-.36, .5, -.55, .26); p.bezierCurveTo(-.75, .5, -.95, .74, -1.12, .62); p.quadraticCurveTo(-1.2, .5, -.94, 0); p.quadraticCurveTo(-1.2, -.5, -1.12, -.62); p.bezierCurveTo(-.95, -.74, -.75, -.5, -.55, -.26); p.quadraticCurveTo(-.36, -.46, -.2, -.52); p.quadraticCurveTo(-.2, -.82, .06, -.76); p.quadraticCurveTo(.26, -.7, .3, -.58); p.bezierCurveTo(.6, -.56, .94, -.42, 1, 0); },
    marks() {
      rib(cut(-1.3, 0, 1.3, 0), .035); rib(P(p => p.arc(0.82, 0.1, .62, 2.6, 3.7)), .05);
    },
    front() {
      shine(.08, .36, .26, .075, -.08, .85);
    }
  },
  angelfish: {
    color: '#ffcf1c', eye: [.52, .1, .145],
    shape: p => { p.moveTo(.92, 0); p.quadraticCurveTo(.66, .5, .1, .7); p.quadraticCurveTo(-.3, 1.24, -.62, 1.14); p.quadraticCurveTo(-.5, .7, -.6, .24); p.quadraticCurveTo(-.86, .5, -1.06, .42); p.quadraticCurveTo(-.92, 0, -1.06, -.42); p.quadraticCurveTo(-.86, -.5, -.6, -.24); p.quadraticCurveTo(-.5, -.7, -.62, -1.14); p.quadraticCurveTo(-.3, -1.24, .1, -.7); p.quadraticCurveTo(.66, -.5, .92, 0); },
    marks() {
      rib(cut(-1.3, 0, 1.3, 0), .035); rib(P(p => p.arc(0.84, 0.04, .62, 2.6, 3.7)), .05);
    },
    front() {
      shine(.1, .36, .26, .075, -.08, .85);
    }
  },
  puffer: {
    color: '#35c46a', eye: [.48, .2, .145],
    shape: p => { p.moveTo(.9, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * 5.5 + .1, b = a + .23, e = a + .458; p.lineTo(.78 * Math.cos(a) + .1, .74 * Math.sin(a)); p.lineTo(.98 * Math.cos(b) + .1, .94 * Math.sin(b)); p.lineTo(.78 * Math.cos(e) + .1, .74 * Math.sin(e)); if (i === 5) { p.lineTo(-.72, .12); p.lineTo(-1.1, .36); p.quadraticCurveTo(-1.2, 0, -1.1, -.36); p.lineTo(-.72, -.12); } } },
    marks() {
      rib(cut(-1.3, 0, 1.3, 0), .035); rib(P(p => p.arc(0.8, 0.14, .62, 2.6, 3.7)), .05);
    },
    front() {
      shine(.06, .36, .26, .075, -.08, .85);
    }
  },
  shark: {
    color: '#5b86b8', eye: [.66, .1, .145],
    shape: p => { p.moveTo(1.14, .06); p.bezierCurveTo(.9, .34, .5, .4, .24, .4); p.quadraticCurveTo(.06, .82, -.16, .8); p.quadraticCurveTo(-.18, .5, -.2, .34); p.quadraticCurveTo(-.6, .24, -.84, .14); p.quadraticCurveTo(-1, .6, -1.2, .62); p.quadraticCurveTo(-1.08, .1, -1.14, -.36); p.quadraticCurveTo(-.96, -.3, -.84, -.06); p.quadraticCurveTo(-.5, -.24, -.06, -.3); p.quadraticCurveTo(-.2, -.64, -.06, -.66); p.quadraticCurveTo(.26, -.56, .4, -.3); p.bezierCurveTo(.76, -.26, .98, -.14, 1.14, .06); },
    marks() {
      rib(cut(-1.3, 0, 1.3, 0), .035); rib(P(p => p.arc(0.98, 0.04, .62, 2.6, 3.7)), .05);
    },
    front() {
      shine(.24, .24, .26, .075, -.08, .85);
    }
  },
  swordfish: {
    color: '#8a55e0', eye: [.3, .1, .1],
    shape: p => { p.moveTo(1.22, .06); p.lineTo(.56, .14); p.quadraticCurveTo(.36, .32, .1, .34); p.quadraticCurveTo(-.06, .8, -.3, .76); p.quadraticCurveTo(-.3, .46, -.4, .26); p.lineTo(-.84, .1); p.quadraticCurveTo(-1, .56, -1.2, .58); p.quadraticCurveTo(-1.04, 0, -1.2, -.56); p.quadraticCurveTo(-1, -.54, -.84, -.08); p.quadraticCurveTo(-.5, -.24, -.16, -.3); p.quadraticCurveTo(-.24, -.56, -.1, -.56); p.quadraticCurveTo(.12, -.5, .2, -.28); p.quadraticCurveTo(.44, -.2, .56, -.04); p.closePath(); },
    marks() {
      rib(cut(-1.3, 0, 1.3, 0), .035); rib(P(p => p.arc(0.62, 0.04, .62, 2.6, 3.7)), .05);
    },
    front() {
      shine(-.12, .17, .26, .075, -.08, .85);
    }
  },
  whale: {
    color: '#3b78e0', wide: true, eye: [.66, .05, .055],
    shape: p => { p.moveTo(1.12, -.02); p.bezierCurveTo(1.1, .44, .5, .52, .1, .42); p.bezierCurveTo(-.3, .34, -.55, .1, -.78, .18); p.quadraticCurveTo(-.92, .24, -.94, .42); p.quadraticCurveTo(-1, .56, -1.2, .52); p.quadraticCurveTo(-1.18, .34, -1.06, .24); p.quadraticCurveTo(-1.2, .16, -1.2, -.02); p.quadraticCurveTo(-1, -.04, -.9, .04); p.bezierCurveTo(-.7, -.2, -.5, -.42, 0, -.5); p.bezierCurveTo(.6, -.56, 1.1, -.4, 1.12, -.02); },
    marks() {
      flat('#e4f0ff', P(p => { p.moveTo(1.3, -.12); p.quadraticCurveTo(.8, -.2, .5, -.2); p.quadraticCurveTo(-.1, -.2, -.62, -.12); p.lineTo(-.4, -.8); p.lineTo(1.3, -.8); p.closePath(); }));
      for (const a of [-.3, -.37, -.44]) line('rgba(40,80,150,.28)', .018, cut(-.2, a, 1.05, a + .03));
      line('rgba(10,20,70,.5)', .028, P(p => { p.moveTo(1.14, -.1); p.quadraticCurveTo(.86, -.2, .72, -.08); }));
    },
    front() {
      part('#2f63c4', P(p => { p.moveTo(.42, -.2); p.quadraticCurveTo(.2, -.24, -.02, -.52); p.quadraticCurveTo(.26, -.58, .5, -.28); p.closePath(); }), 1);
      shine(.42, .3, .34, .055, -.06, .85);
    }
  },
  seahorse: {
    color: '#ff8fb0', eye: [.12, .66, .11],
    shape: p => { p.moveTo(.68, .62); p.lineTo(.68, .46); p.quadraticCurveTo(.34, .44, .2, .3); p.quadraticCurveTo(.54, .04, .42, -.28); p.quadraticCurveTo(.32, -.66, .06, -.82); p.lineTo(-.12, -.76); p.quadraticCurveTo(-.06, -.44, -.1, -.2); p.lineTo(-.44, -.26); p.quadraticCurveTo(-.52, 0, -.4, .18); p.lineTo(-.14, .12); p.quadraticCurveTo(-.16, .4, -.26, .6); p.lineTo(-.34, .84); p.lineTo(-.12, .84); p.lineTo(-.04, 1.06); p.lineTo(.1, .9); p.lineTo(.26, 1); p.quadraticCurveTo(.3, .84, .38, .7); },
    behind() {
      line('#ff8fb0', .2, P(p => { p.moveTo(0, -.72); p.quadraticCurveTo(-.2, -.95, -.02, -1.1); p.quadraticCurveTo(.22, -1.18, .24, -.98); }));
      line('rgba(255,255,255,.4)', .05, P(p => { p.moveTo(-.1, -.8); p.quadraticCurveTo(-.2, -.95, -.04, -1.05); }));
    },
    marks() {
      for (const a of [.12, -.06, -.24, -.42]) rib(P(p => { p.moveTo(-.1, a - .03); p.quadraticCurveTo(.2, a - .1, .6, a + .02); }), .045);
    },
    front() {
      shine(.3, -.02, .08, .22, -.08, .85);
    }
  },
  anglerfish: {
    color: '#9a3f8f', eye: [.3, .34, .15],
    shape: p => { p.moveTo(.86, .32); p.quadraticCurveTo(.5, .78, 0, .74); p.quadraticCurveTo(-.45, .66, -.66, .2); p.lineTo(-1.08, .46); p.quadraticCurveTo(-1.18, 0, -1.08, -.46); p.lineTo(-.66, -.16); p.quadraticCurveTo(-.4, -.8, .2, -.76); p.quadraticCurveTo(.72, -.68, .94, -.3); p.quadraticCurveTo(.6, -.24, .34, -.02); p.quadraticCurveTo(.6, .06, .86, .32); },
    behind() {
      // lantern, and the dark of its mouth
      line('#7a2f72', .07, P(p => { p.moveTo(.08, .68); p.quadraticCurveTo(.3, 1.14, .84, 1.02); }));
      x.save(); x.shadowColor = '#fff27a'; x.shadowBlur = 16; flat('#fff27a', ball(.92, .92, .13)); x.restore(); part('#ffe14a', ball(.92, .92, .14), .5);
      flat('#3a0f35', P(p => { p.moveTo(.3, -.02); p.lineTo(.82, .3); p.quadraticCurveTo(.78, 0, .9, -.3); p.closePath(); }));
    },
    marks() {
      rib(cut(-1.3, 0, .1, 0), .035);
    },
    front() {
      for (const [a, b, d] of [[.46, .08, -1], [.6, .15, -1], [.74, .24, -1], [.5, -.14, 1], [.65, -.21, 1], [.8, -.26, 1]]) flat('#fffbe8', P(p => { p.moveTo(a - .06, b); p.lineTo(a + .06, b + .02); p.lineTo(a, b + d * .15); p.closePath(); }));
      shine(-.12, .44, .26, .075, -.08, .85);
    }
  },
  octopus: {
    color: '#ee4a5c', eye: [.58, .16, .145],
    shape: p => { p.moveTo(1.02, .1); p.bezierCurveTo(1.02, .56, .74, .8, .38, .8); p.bezierCurveTo(-.02, .8, -.2, .5, -.24, .2); p.quadraticCurveTo(-.3, -.2, -.2, -.42); p.bezierCurveTo(0, -.62, .4, -.6, .66, -.5); p.bezierCurveTo(.92, -.4, 1.02, -.2, 1.02, .1); },
    behind() {
      // arms trail behind
      for (const [y0, x1, y1, x2, y2] of [[.3, -.7, .62, -1.1, .44], [.08, -.72, .22, -1.16, .02], [-.14, -.7, -.16, -1.14, -.38], [-.34, -.56, -.5, -.92, -.82], [-.44, -.2, -.84, -.4, -1.08]]) {
        const arm = P(p => { p.moveTo(0, y0); p.quadraticCurveTo(x1, y1, x2, y2); }); line('#c4324a', .2, arm); x.save(); x.translate(0, .02); line('#ee4a5c', .15, arm); x.restore(); x.save(); x.translate(0, .055); line('rgba(255,255,255,.38)', .035, arm); x.restore();
      }
    },
    marks() {
      for (const [a, b, q] of [[.02, .5, .09], [.2, .24, .06], [-.06, .18, .07]]) flat('#ff8e97', ball(a, b, q)); line('rgba(80,0,25,.55)', .035, P(p => p.arc(.8, -.12, .13, 3.6, 5.6)));
    },
    front() {
      shine(.16, .36, .26, .075, -.08, .85);
    }
  }
};
