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
  gear: [13],                           // one tooth
  land: [70],                           // the whole block coming down
  arm: [9]
};
// How strong each pulse is, 1 to 255, for the Android app, which can set it. The gaps are 0.
const STRENGTHS = {
  rocker: [255], down: [190], up: [90], pop: [90, 0, 220], unpop: [90], notch: [120], step: [90], roll: [50], snap: [80, 0, 255], gear: [100], land: [200], arm: [45]
};
export const strengthOf = feel => STRENGTHS[Object.keys(FEELS).find(kind => FEELS[kind] === feel)];
const total = feel => feel.reduce((sum, ms) => sum + ms, 0);

// The one thing to feel out of everything that has just happened: the biggest
export function feelOf(events) {
  return events.map(({kind}) => FEELS[kind]).filter(Boolean).reduce((best, feel) => !best || total(feel) > total(best) ? feel : best, null);
}
// A small tick does not cut short something bigger that is still going. now: milliseconds
let until = 0, size = 0;
export function next(events, now) {
  const feel = feelOf(events); if (!feel) return null;
  const long = total(feel); if (now < until && long < size) return null;
  until = now + long; size = long; return feel;
}
