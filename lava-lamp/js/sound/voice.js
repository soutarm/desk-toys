// The sound of the lamp. Runs on the browser's own sound thread, so it stands alone: speaker.js sends it a few numbers every
// frame, worked out in listen.js.
//   heat: how hot the bulb runs. candle: this lamp has a flame, not a bulb. flow: how much the wax is moving, 0 to 1.
//   part, join: a blob has just pulled away or melted in, and how big it was, 0 to 1. side: where, -1 to 1. burst: a shake broke the wax.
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
  // fade: how fast it dies away. rise: how much its pitch climbs each second, up to half as high again. side: -1 left to 1 right
  add(pitch, fade, loud, rise = 0, side = 0) {
    const note = this.notes[this.next = (this.next + 1) % this.notes.length];
    Object.assign(note, {pitch, fade, loud, rise, top: pitch * 1.55, end: pitch * .7, x: 1, y: 0, left: loud * Math.min(1, 1 - side), right: loud * Math.min(1, 1 + side)});
  }
  play(left, right) {
    const n = left.length;
    for (const note of this.notes) {
      if (!note.loud) continue;
      const turn = TAU * note.pitch / this.rate, die = Math.exp(-note.fade / this.rate), c = Math.cos(turn) * die, s = Math.sin(turn) * die;
      let {x, y} = note;
      for (let i = 0; i < n; i++) { const was = x; x = x * c - y * s; y = was * s + y * c; left[i] += y * note.left; right[i] += y * note.right; }
      note.x = x; note.y = y; note.pitch = Math.max(note.end, Math.min(note.pitch * (1 + note.rise * n / this.rate), note.top));
      if (x * x + y * y < 1e-7) note.loud = 0;
    }
  }
}
export class Voice {
  constructor(rate) {
    this.rate = rate; this.want = {heat: 1, candle: 0, flow: 0, touch: 0}; this.now = {heat: 1, candle: 0, flow: 0, touch: 0};
    this.pink = new Pink(); this.warm = [new Filter(rate, 420, .7), new Filter(rate, 420, .7)]; this.wax = new Filter(rate, 260, 1.2); this.flame = new Filter(rate, 500, .8); this.snap = new Filter(rate, 2600, 2);
    this.rings = new Rings(rate, 40); this.turns = [0, 0, 0, 0, 0, 0]; this.drift = 0; this.flicker = 0; this.flickerTo = 0; this.flickerFor = 0; this.later = [];
  }
  hear(news) {
    for (const k in this.want) if (k in news) this.want[k] = news[k];
    const {side = 0} = news;
    if (news.part) this.bloop(news.part, side, 1); if (news.join) this.bloop(news.join, side, -1);
    if (news.burst) for (let i = 0; i < 14; i++) this.later.push({wait: chance() * .7, size: chance() * .5, side: noise() * .7, way: 1});
  }
  // A round, soft note under water. Parting, it slides up. Joining, it slides down.
  bloop(size, side, way) {
    const pitch = (400 - 190 * size) * (.9 + chance() * .2), loud = .10 + .10 * size;
    this.rings.add(pitch * (way > 0 ? .8 : 1.15), 9, loud, way > 0 ? 3.2 : -1.7, side); this.rings.add(pitch * (way > 0 ? 1.62 : 2.2), 20, loud * .22, way > 0 ? 3 : -1.5, side);
  }
  play(left, right) {
    const {rate, want, now} = this, n = left.length, time = n / rate;
    for (const k in want) now[k] += (want[k] - now[k]) * Math.min(1, time * 3);
    this.later = this.later.filter(b => (b.wait -= time) > 0 || (this.bloop(b.size, b.side, b.way), false));
    this.rings.play(left, right);
    this.drift += time; if ((this.flickerFor -= time) < 0) { this.flickerFor = .05 + chance() * .22; this.flickerTo = chance(); }
    this.flicker += (this.flickerTo - this.flicker) * Math.min(1, time * 14);
    const {heat, candle, flow, touch} = now, bulb = (1 - candle) * (.6 + .4 * heat), sway = .85 + .15 * Math.sin(this.drift * .7) * Math.sin(this.drift * .23 + 1);
    // the hum of a lamp plugged into the wall: a hundred beats a second and its overtones, each pair slightly apart so that it breathes
    const notes = [[100, .030], [100.35, .024], [200, .020], [200.6, .017], [300, .009], [400, .006]], steps = notes.map(([pitch]) => pitch / rate);
    const loud = notes.map(([, l], i) => l * bulb * sway * (i > 3 ? .6 + .6 * heat : 1));
    this.flame.tune(260 + 380 * this.flicker, .8); this.wax.tune(190 + 260 * flow + 200 * touch, 1.1);
    const air = .035 * bulb, burn = candle * (.05 + .10 * this.flicker), move = .16 * Math.pow(flow, 1.2) + .25 * touch, spits = candle * 5 / rate;
    for (let i = 0; i < n; i++) {
      let hum = 0; for (let k = 0; k < 6; k++) { this.turns[k] = (this.turns[k] + steps[k]) % 1; hum += Math.sin(this.turns[k] * TAU) * loud[k]; }
      const a = this.pink.next(), b = this.pink.next(); this.warm[0].run(a); this.warm[1].run(b); this.wax.run(a);
      let L = hum + this.warm[0].low * air + this.wax.band * move, R = hum + this.warm[1].low * air + this.wax.band * move;
      if (candle > .01) { this.flame.run(b); this.snap.run(chance() < spits ? noise() * 5 * chance() : 0); const f = this.flame.low * burn + this.snap.band * .5; L += f; R += f; }
      left[i] = Math.tanh(left[i] + L); right[i] = Math.tanh(right[i] + R);
    }
  }
}

if (globalThis.registerProcessor) registerProcessor('voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.voice = new Voice(sampleRate); this.port.onmessage = e => this.voice.hear(e.data); }
  process(_, [[left, right]]) { this.voice.play(left, right || new Float32Array(left.length)); return true; }
});
