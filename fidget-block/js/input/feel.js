// What each thing feels like. A page can only turn the motor on and off, not set how strong it is, so the difference is all in the rhythm:
// [on, off, on...] in milliseconds. Anything under about 10 is barely felt, and a longer pulse feels stronger.
const FEELS = {
  rocker: [38],                         // one heavy clunk
  down: [22], up: [10],                 // in firmly, out lightly
  pop: [12, 28, 30],                    // gives way, then bursts
  unpop: [14],
  notch: [11],                          // one crisp tick
  step: [15],
  roll: [8],                            // the ball in the dial, rolling
  snap: [10, 22, 42],                   // lets go, then slams home
  steel: [18, 18, 14, 18, 10],          // a rattle that dies away
  touch: [10],                          // a soft meeting of balls
  part: [8, 30, 8],
  rim: [14],
  land: [70],                           // the whole block coming down
  arm: [9]
};
const total = feel => feel.reduce((sum, ms) => sum + ms, 0);

// The one thing to feel out of everything that has just happened: the biggest
export function feelOf(events) {
  return events.map(({kind, hard}) => kind === 'steel' && hard < .35 ? FEELS.touch : kind === 'rim' && hard < .3 ? null : FEELS[kind]).filter(Boolean).reduce((best, feel) => !best || total(feel) > total(best) ? feel : best, null);
}
// A small tick does not cut short something bigger that is still going. now: milliseconds
let until = 0, size = 0;
export function next(events, now) {
  const feel = feelOf(events); if (!feel) return null;
  const long = total(feel); if (now < until && long < size) return null;
  until = now + long; size = long; return feel;
}
