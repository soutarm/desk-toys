// The sound of the tank, made from what the liquid is doing. Runs on the browser's own sound thread, so it stands alone:
// speaker.js sends it a few numbers every frame, worked out in listen.js.
//
// Most of what we hear as water is bubbles, each one ringing like a small bell at a pitch set by its size, and rising as it
// nears the surface. So the slosh is a crowd of those over a low wash, and the fizz is thousands of the tiniest ones popping.
//   move: how fast the liquid runs. rush: how hard it is being thrown about. fizz: how much froth there is. Each 0 to 1.
//   thick: 0 watery to 1 syrupy. side: which side is busiest, -1 to 1. glug: the boat is under. knock: it hit the glass.
//   plane: 0 none, or how loud. jet: it is the jet. at: where it is, -1 to 1.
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
export class Voice {
  constructor(rate) {
    this.rate = rate; this.want = {move: 0, rush: 0, fizz: 0, thick: .5, side: 0, glug: 0, plane: 0, jet: 0, at: 0}; this.now = {...this.want};
    this.pink = [new Pink(), new Pink()]; this.wash = [new Filter(rate, 300, .7), new Filter(rate, 300, .7)]; this.body = new Filter(rate, 380, 1.4);
    this.fizz = [[3100, 3], [5400, 3.5], [8600, 3]].map(([pitch, sharp]) => new Filter(rate, pitch, sharp)); this.rings = new Rings(rate, 72);
    this.hum = new Filter(rate, 700, 1); this.turn = 0; this.beat = 0; this.lap = 0; this.lapTo = 0; this.lapFor = 0; this.owed = 0;
  }
  hear(news) {
    Object.assign(this.want, news);
    if (news.knock) {                                      // plastic on glass
      const hard = clamp(news.knock, .1, 1), tone = .92 + chance() * .16;
      for (const [pitch, fade, loud] of [[620, 70, .5], [1480, 95, .32], [2650, 140, .2], [4300, 220, .1]]) this.rings.add(pitch * tone, fade, loud * hard * hard * .5, 0, this.want.at2 || 0);
    }
  }
  // A bubble of a size, in millimetres
  bubble(size, loud, side) {
    const fade = 130 / size + 228 * Math.pow(size, -1.5) + 6, climbs = chance() < .45 ? 1 + 9 * chance() : .4;
    this.rings.add(3260 / size, fade, loud, climbs, clamp(side + noise() * .6, -1, 1));
  }
  play(left, right) {
    const {rate, want, now, rings} = this, n = left.length, time = n / rate;
    for (const k in want) { const quick = k === 'rush' ? (want[k] > now[k] ? 22 : 5) : k === 'plane' ? 4 : 9; now[k] += (want[k] - now[k]) * Math.min(1, time * quick); }
    const {move, rush, fizz, thick, side, glug, plane, jet, at} = now, runny = 1 - .6 * thick, stir = clamp(move * .8 + rush * .7, 0, 1.4);

    // small waves lapping: the wash is never quite steady
    if ((this.lapFor -= time) < 0) { this.lapFor = .18 + chance() * .5; this.lapTo = chance(); }
    this.lap += (this.lapTo - this.lap) * Math.min(1, time * 4);
    const swell = .55 + .45 * this.lap, deep = 300 + 900 * stir * (1.1 - .35 * thick) * (.7 + .5 * this.lap);
    this.wash[0].tune(deep, .7); this.wash[1].tune(deep * 1.07, .7); this.body.tune(300 + 520 * rush + 160 * this.lap, 1.5);
    const washLoud = .62 * Math.pow(stir, 1.1) * swell, bodyLoud = .8 * Math.pow(rush, 1.2) * swell;

    // bubbles in the slosh: more and bigger the harder it is stirred, and a big one now and then when the boat is under
    this.owed += time * (2.5 * Math.min(1, move * 6) + 230 * Math.pow(stir, 1.35) * runny + 16 * glug);
    while (this.owed > chance()) {
      this.owed -= 1; const big = glug > .5 && chance() < .4, small = chance(), size = big ? 6 + chance() * 6 : (1.5 + 8.5 * Math.pow(small, 2.6)) * (1 + .35 * thick);
      this.bubble(size, (big ? .13 : .045 + .075 * stir) * Math.pow(size / 6, .9) * Math.pow(chance(), 1.4), side);
    }
    rings.play(left, right);

    const pops = (25 * Math.min(1, fizz * 8) + 2600 * Math.pow(fizz, 1.25)) / rate, hiss = .035 * Math.pow(fizz, 1.2), [f1, f2, f3] = this.fizz, l = Math.min(1, 1 - side * .5), r = Math.min(1, 1 + side * .5);
    const spin = (jet > .5 ? 0 : 92 + 5 * at) / rate, drone = plane * .032;
    for (let i = 0; i < n; i++) {
      const a = this.pink[0].next(), b = this.pink[1].next(); this.wash[0].run(a); this.wash[1].run(b); this.body.run(a);
      const mid = this.body.band * bodyLoud;
      let L = this.wash[0].low * washLoud + mid * l, R = this.wash[1].low * washLoud + mid * r;
      if (fizz > .002) {
        const w = noise(), pop = chance() < pops ? Math.min(9, .55 * Math.pow(chance() + .004, -.55)) * (w < 0 ? -1 : 1) : 0, x = pop * .55 + w * hiss;
        f1.run(x); f2.run(x); f3.run(x); const s = f1.band * .8 + f2.band + f3.band * .8; L += s * l; R += s * r;
      }
      if (drone > .0005) {                                 // a small engine, or the rush of a jet
        this.turn = (this.turn + spin) % 1; this.beat = (this.beat + 23 / rate) % 1;
        this.hum.run(jet > .5 ? a * 2.2 : (this.turn * 2 - 1) * (.75 + .25 * Math.sin(this.beat * TAU)));
        const s = this.hum.low * drone; L += s * (1 - at * .7); R += s * (1 + at * .7);
      }
      left[i] = Math.tanh(left[i] + L); right[i] = Math.tanh(right[i] + R);
    }
  }
}

if (globalThis.registerProcessor) registerProcessor('voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.voice = new Voice(sampleRate); this.port.onmessage = e => this.voice.hear(e.data); }
  process(_, [[left, right]]) { this.voice.play(left, right || new Float32Array(left.length)); return true; }
});
