// The clicks and snaps. Runs on the browser's own sound thread, so it stands alone: speaker.js sends it a few numbers every frame.
//   events: what has just happened, each with a kind from the list below, hard (0 to 1) and at (-1 left to 1 right). spin: how fast the spinner turns.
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
  rocker: {ring: [[1650, 160, .2], [2900, 210, .14], [310, 70, .22]], tick: [2600, 700, .6]}, down: {ring: [[1200, 170, .12], [240, 80, .2]], tick: [1900, 800, .4]}, up: {ring: [[1850, 190, .12], [380, 110, .1]], tick: [2900, 900, .35]},
  pop: {ring: [[330, 48, .34], [620, 80, .12]], tick: [1100, 500, .35], rise: 9}, unpop: {ring: [[560, 60, .2]], tick: [1500, 700, .2], rise: -5}, notch: {ring: [[2300, 260, .1], [3700, 320, .07], [420, 150, .08]], tick: [3300, 1300, .3]},
  roll: {ring: [[1900, 280, .035], [3100, 340, .025]], tick: [2400, 1500, .16]},
  step: {ring: [[1500, 190, .12], [2900, 260, .09], [300, 100, .12]], tick: [2800, 1000, .35]},
  snap: {ring: [[980, 120, .16], [2150, 190, .13], [190, 60, .26]], tick: [2200, 650, .5]}, steel: {ring: [[2900, 100, .2], [4700, 130, .18], [7100, 180, .1]], tick: [4600, 1100, .4]}, part: {ring: [[1700, 170, .1]], tick: [2500, 1000, .25]},
  rim: {ring: [[720, 110, .16], [1500, 170, .08]], tick: [1500, 800, .25]}, land: {ring: [[120, 26, .42], [205, 40, .25], [470, 85, .08]], tick: [500, 260, .4]}
};
export class Voice {
  constructor(rate) { this.rate = rate; this.rings = new Rings(rate, 64); this.ticks = Array.from({length: 8}, () => ({loud: 0, filter: new Filter(rate, 2000, .9)})); this.next = 0; this.spin = 0; this.want = 0; this.turn = 0; this.pink = new Pink(); this.air = new Filter(rate, 500, 1.2); }
  hear({events = [], spin}) {
    if (spin !== undefined) this.want = spin;
    for (const {kind, hard = 1, at = 0} of events) {
      if (!KINDS[kind]) continue;
      const {ring, tick, rise = 0} = KINDS[kind], off = 1 + noise() * .025, loud = hard * (.4 + .6 * hard);
      for (const [pitch, fade, share] of ring) this.rings.add(pitch * off, fade, share * loud, rise, at * .4);
      const burst = this.ticks[this.next = (this.next + 1) % 8]; burst.filter.tune(tick[0] * off, .9); burst.loud = tick[2] * loud; burst.die = Math.exp(-tick[1] / this.rate);
    }
  }
  play(left, right) {
    const {rate} = this, n = left.length; this.rings.play(left, right); this.spin += (this.want - this.spin) * Math.min(1, n / rate * 12);
    const whir = Math.min(1, this.spin / 40), step = this.spin * 3 / (2 * Math.PI) / rate; this.air.tune(260 + 900 * whir, 1.2);       // three arms go past each turn
    for (let i = 0; i < n; i++) {
      let s = 0; for (const t of this.ticks) if (t.loud > 1e-4) { t.filter.run(noise() * t.loud); s += t.filter.band; t.loud *= t.die; }
      if (whir > .004) { this.turn = (this.turn + step) % 1; this.air.run(this.pink.next()); s += this.air.band * whir * (.35 + .5 * Math.pow(.5 + .5 * Math.cos(this.turn * TAU), 3)) * .5; }
      left[i] = Math.tanh(left[i] + s); right[i] = Math.tanh(right[i] + s);
    }
  }
}

if (globalThis.registerProcessor) registerProcessor('voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.voice = new Voice(sampleRate); this.port.onmessage = e => this.voice.hear(e.data); }
  process(_, [[left, right]]) { this.voice.play(left, right || new Float32Array(left.length)); return true; }
});
