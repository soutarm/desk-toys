// What each thing feels like. A page can only turn the motor on and off, not set how strong it is, so the difference is all in the rhythm:
// [on, off, on...] in milliseconds. Anything under about 10 is barely felt, and a longer pulse feels stronger.
const FEELS = {
  pull: [18], let: [9],                 // a lever going down, and springing back
  plop: [12],                           // the first of it landing
  pluck: [11], knock: [14],             // a cherry leaving the bowl, and landing on something hard
  roll: [10], dock: [10, 24, 30]        // the belt setting off, and a cone clicking into place
};
// How strong each pulse is, 1 to 255, for the Android app, which can set it. The gaps are 0.
const STRENGTHS = {pull: [150], let: [80], plop: [70], pluck: [80], knock: [90], roll: [60], dock: [90, 0, 190]};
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
