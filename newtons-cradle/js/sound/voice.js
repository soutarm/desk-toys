// The click of steel on steel. Runs on the browser's own sound thread, so it stands alone: speaker.js sends it a few numbers for each knock.
//   knock: how hard, 0 to 1. side: where, -1 left to 1 right. wait: seconds until it sounds.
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
      note.x = x; note.y = y; note.pitch = Math.min(note.pitch * (1 + note.rise * n / this.rate), 15000);
      if (x * x + y * y < 1e-7) note.loud = 0;
    }
  }
}
// What rings: hard steel, so everything is high, and nothing below 4500. Each note is a pair very slightly apart, which gives the shimmer of metal.
// pitch, how fast it fades, how loud, and how much of it only a hard knock brings out
const MODES = [[4870, 85, .05, .2], [7240, 68, .17, .3], [7296, 64, .13, .3], [10480, 88, .16, .6], [10560, 82, .11, .6], [13600, 130, .10, 1], [8890, 30, .02, .5]];
export class Voice {
  constructor(rate) { this.rate = rate; this.rings = new Rings(rate, 64); this.later = []; this.hiss = 0; this.side = 0; this.bite = new Filter(rate, 10000, .8); }
  hear(news) { if (news.knock) this.later.push({...news}); }
  click({knock, side = 0}) {
    const loud = Math.pow(knock, 1.15), off = 1 + noise() * .012;                                 // no two are quite the same
    for (const [pitch, fade, share, hard] of MODES) this.rings.add(pitch * off * (1 + noise() * .004), fade, share * loud * (1 - hard + hard * knock) * 1.5, 0, side);
    this.hiss = Math.max(this.hiss, loud * knock * .5); this.side = side;
  }
  play(left, right) {
    const {rate} = this, n = left.length, time = n / rate, die = Math.exp(-900 / rate);
    this.later = this.later.filter(news => (news.wait = (news.wait || 0) - time) > 0 || (this.click(news), false));
    this.rings.play(left, right);
    for (let i = 0; i < n; i++) {
      let tick = 0; if (this.hiss > 1e-4) { this.bite.run(noise() * this.hiss); tick = this.bite.band; this.hiss *= die; }      // the instant they touch
      left[i] = Math.tanh(left[i] + tick * Math.min(1, 1 - this.side)); right[i] = Math.tanh(right[i] + tick * Math.min(1, 1 + this.side));
    }
  }
}

if (globalThis.registerProcessor) registerProcessor('voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.voice = new Voice(sampleRate); this.port.onmessage = e => this.voice.hear(e.data); }
  process(_, [[left, right]]) { this.voice.play(left, right || new Float32Array(left.length)); return true; }
});
