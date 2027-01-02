// The clicks and snaps. Runs on the browser's own sound thread, so it stands alone: speaker.js sends it a few numbers every frame.
//   events: what has just happened, each with a kind from the list below, hard (0 to 1) and at (-1 left to 1 right).
//   pour: how fast it is coming out. laying: it is landing. belt: how fast the belt is going. stir: fingers in the cream. Each 0 to 1.
const TAU = Math.PI * 2;
let seed = 2463534242;
const noise = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2147483648 - 1; };       // -1 to 1
const chance = () => (noise() + 1) / 2;                                                                                          // 0 to 1
const clamp = (a, lo, hi) => a < lo ? lo : a > hi ? hi : a;

// A filter. After run(x), band is the part of the sound near its pitch, and low the part below it.
class Filter {
  constructor(rate, pitch = 1000, sharp = 1) { this.rate = rate; this.p = this.q = this.low = this.band = 0; this.tune(pitch, sharp); }
  tune(pitch, sharp) { const g = Math.tan(Math.PI * Math.min(pitch / this.rate, .45)); this.g = g; this.k = 1 / sharp; this.a = 1 / (1 + g * (g + this.k)); }
  run(x) {
    const band = this.a * (this.p + this.g * (x - this.q)), low = this.q + this.g * band;
    this.p = 2 * band - this.p; this.q = 2 * low - this.q; this.low = low; this.band = band * this.k;
  }
}
// Noise that is softer the higher it is, like most of nature
class Pink {
  constructor() { this.a = this.b = this.c = 0; }
  next() { const w = noise(); this.a = .99765 * this.a + w * .099046; this.b = .963 * this.b + w * .2965164; this.c = .57 * this.c + w * 1.0526913; return (this.a + this.b + this.c + w * .1848) * .22; }
}
// Many short ringing notes at once
class Rings {
  constructor(rate, most) { this.rate = rate; this.notes = Array.from({length: most}, () => ({loud: 0})); this.next = 0; }
  // fade: how fast it dies away. rise: how much its pitch climbs each second. side: -1 left to 1 right
  add(pitch, fade, loud, rise = 0, side = 0) {
    const note = this.notes[this.next = (this.next + 1) % this.notes.length];
    Object.assign(note, {pitch, fade, loud, rise, x: 1, y: 0, left: loud * Math.min(1, 1 - side), right: loud * Math.min(1, 1 + side)});
  }
  play(left, right) {
    const n = left.length;
    for (const note of this.notes) {
      if (!note.loud) continue;
      const turn = TAU * note.pitch / this.rate, die = Math.exp(-note.fade / this.rate), c = Math.cos(turn) * die, s = Math.sin(turn) * die;
      let {x, y} = note;
      for (let i = 0; i < n; i++) { const was = x; x = x * c - y * s; y = was * s + y * c; left[i] += y * note.left; right[i] += y * note.right; }
      note.x = x; note.y = y; note.pitch = Math.min(note.pitch * (1 + note.rise * n / this.rate), 12000);
      if (x * x + y * y < 1e-7) note.loud = 0;
    }
  }
}
// For each kind: the notes that ring, as [pitch, how fast it fades, how loud], then a tick of noise as [pitch, how fast it fades, how loud], and how far the pitch slides
const KINDS = {
  pull: {ring: [[640, 90, .16], [1480, 150, .09], [230, 60, .2]], tick: [1900, 800, .3]}, let: {ring: [[820, 110, .12], [1900, 180, .07], [310, 80, .12]], tick: [2400, 900, .25]},
  plop: {ring: [[260, 26, .26], [410, 40, .1]], tick: [700, 300, .12], rise: 2.2}, roll: {ring: [[180, 50, .12]], tick: [900, 400, .12]},
  pluck: {ring: [[520, 32, .2], [1040, 60, .09]], tick: [2600, 900, .14], rise: 4}, knock: {ring: [[330, 60, .2], [760, 110, .1]], tick: [1200, 700, .2]}, tick: {ring: [[3900, 260, .04]], tick: [5200, 1500, .2]}, rattle: {ring: [], tick: [4300, 420, .2]},
  dock: {ring: [[420, 70, .2], [980, 120, .12], [160, 45, .24]], tick: [1500, 600, .35]}
};
export class Voice {
  constructor(rate) {
    this.rate = rate; this.rings = new Rings(rate, 64); this.ticks = Array.from({length: 8}, () => ({loud: 0, filter: new Filter(rate, 2000, .9)})); this.next = 0; this.pink = new Pink();
    this.want = {pour: 0, laying: 0, belt: 0, stir: 0}; this.now = {...this.want}; this.turn = 0; this.motor = new Filter(rate, 420, .8); this.cream = new Filter(rate, 620, 1.1); this.soft = new Filter(rate, 1500, .7); this.rub = new Filter(rate, 480, .9); this.squish = new Filter(rate, 900, 1.6); this.fold = .5; this.foldTo = .5; this.foldFor = 0;
  }
  hear({events = [], ...levels}) {
    for (const k in this.want) if (k in levels) this.want[k] = levels[k];
    for (const {kind, hard = 1, at = 0} of events) {
      if (!KINDS[kind]) continue;
      const {ring, tick, rise = 0} = KINDS[kind], off = 1 + noise() * .03, loud = hard * (.4 + .6 * hard);
      for (const [pitch, fade, share] of ring) this.rings.add(pitch * off, fade, share * loud, rise, at * .5);
      const burst = this.ticks[this.next = (this.next + 1) % 8]; burst.filter.tune(tick[0] * off, .9); burst.loud = tick[2] * loud; burst.die = Math.exp(-tick[1] / this.rate);
    }
  }
  play(left, right) {
    const {rate, want, now} = this, n = left.length, time = n / rate; this.rings.play(left, right);
    for (const k in want) now[k] += (want[k] - now[k]) * Math.min(1, time * (want[k] > now[k] ? 12 : 7));
    // the cream is thick and wet: a low soft noise that swells and sinks as it folds over itself. Under it a small motor.
    if ((this.foldFor -= time) < 0) { this.foldFor = .09 + .16 * chance(); this.foldTo = chance(); } this.fold += (this.foldTo - this.fold) * Math.min(1, time * 11);
    this.cream.tune(430 + 380 * this.fold, 1.3); this.squish.tune(620 + 900 * this.fold, 1.7); const wet = now.pour * (.10 + .2 * this.fold) * (.55 + .45 * now.laying), hum = .012 * now.pour, spin = (98 + 14 * now.pour) / rate, rub = .2 * now.belt, squish = now.stir * (.12 + .4 * this.fold);
    for (let i = 0; i < n; i++) {
      let s = 0; for (const t of this.ticks) if (t.loud > 1e-4) { t.filter.run(noise() * t.loud); s += t.filter.band; t.loud *= t.die; }
      if (wet > .0005) { const x = this.pink.next(); this.cream.run(x); this.soft.run(this.cream.band); s += this.soft.low * wet; this.turn = (this.turn + spin) % 1; this.motor.run(this.turn * 2 - 1); s += this.motor.low * hum; }
      if (squish > .0005) { this.squish.run(this.pink.next()); s += this.squish.band * squish; }
      if (rub > .0005) { this.rub.run(this.pink.next()); s += this.rub.band * rub; }
      left[i] = Math.tanh(left[i] + s); right[i] = Math.tanh(right[i] + s);
    }
  }
}

if (globalThis.registerProcessor) registerProcessor('voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.voice = new Voice(sampleRate); this.port.onmessage = e => this.voice.hear(e.data); }
  process(_, [[left, right]]) { this.voice.play(left, right || new Float32Array(left.length)); return true; }
});
