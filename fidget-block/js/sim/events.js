// What has just happened on the block, for the sound and the buzz. hard: 0 to 1. at: across the side, -1 to 1.
const events = [];
export const note = (kind, hard = 1, at = 0) => { if (events.length < 12) events.push({kind, hard, at}); };
export const takeEvents = () => events.splice(0);
