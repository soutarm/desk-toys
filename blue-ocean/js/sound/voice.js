// The sound of the tank, made from what the liquid is doing. Runs on the browser's own sound thread, so it stands alone:
// speaker.js sends it a few numbers every frame, worked out in listen.js.
//
// Most of what we hear as water is bubbles, each one ringing like a small bell at a pitch set by its size, and rising as it
// nears the surface. So the slosh is a crowd of those over a low wash. Froth is so many tiny ones that they run together into a soft hiss,
// and what makes it soft is that it is even: no pop stands out, and nothing starts, stops or changes pitch suddenly.
//   move: how fast the liquid runs. rush: how hard it is being thrown about. fizz: how much froth there is. Each 0 to 1.
//   thick: 0 watery to 1 syrupy. side: which side is busiest, -1 to 1. glug: the boat is under. knock: it hit the glass.
//   nudge: the boat bumped a fish, of a size. clank: it bumped the plane. from: where, -1 to 1.
//   plane: 0 none, or how loud. jet: it is the jet. pitch, chug, throb: its engine, as in toys/catalogue.js. at: where it is, -1 to 1.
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
    Object.assign(note, {pitch, fade, loud, rise, top: pitch * 1.5, x: 1, y: 0, left: loud * Math.min(1, 1 - side), right: loud * Math.min(1, 1 + side)});
  }
  play(left, right) {
    const n = left.length;
    for (const note of this.notes) {
      if (!note.loud) continue;
      const turn = TAU * note.pitch / this.rate, die = Math.exp(-note.fade / this.rate), c = Math.cos(turn) * die, s = Math.sin(turn) * die;
      let {x, y} = note;
      for (let i = 0; i < n; i++) { const was = x; x = x * c - y * s; y = was * s + y * c; left[i] += y * note.left; right[i] += y * note.right; }
      note.x = x; note.y = y; note.pitch = Math.min(note.pitch * (1 + note.rise * n / this.rate), note.top);
      if (x * x + y * y < 1e-7) note.loud = 0;
    }
  }
}
export class Voice {
  constructor(rate) {
    this.rate = rate; this.want = {move: 0, rush: 0, fizz: 0, thick: .5, side: 0, glug: 0, plane: 0, jet: 0, pitch: 148, chug: 23, throb: .25, at: 0}; this.now = {...this.want};
    this.pink = [new Pink(), new Pink()]; this.wash = [new Filter(rate, 300, .7), new Filter(rate, 300, .7)]; this.body = new Filter(rate, 900, .9); this.under = [new Filter(rate, 420, .7), new Filter(rate, 420, .7)];
    this.floor = [new Filter(rate, 2600, .6), new Filter(rate, 2600, .6)]; this.roof = [new Filter(rate, 7000, .6), new Filter(rate, 7000, .6)]; this.rings = new Rings(rate, 72);
    this.froth = 0; this.shimmer = 1; this.calm = 0; this.tiny = new Rings(rate, 48); this.tinyOwed = 0;
    this.hum = new Filter(rate, 1700, 1.4); this.turn = 0; this.beat = 0; this.lap = 0; this.lapTo = 0; this.lapFor = 0; this.owed = 0;
  }
  hear(news) {
    const {nudge, clank, size = 1, from = 0} = news;
    if (nudge) {                                           // round and soft, lower for a bigger fish, with a few bubbles knocked loose
      const pitch = 330 * Math.pow(size, -.45) * (.94 + chance() * .12), loud = .07 + .28 * nudge; this.rings.add(pitch, 20, loud, -1.6, from); this.rings.add(pitch * 2.1, 42, loud * .35, -1.2, from);
      for (let i = 0; i < 4; i++) this.bubble(2 + 3 * chance(), .03 + .03 * nudge, from);
      return;
    }
    if (clank) {                                           // thin tin
      const tone = .95 + chance() * .1; for (const [pitch, fade, loud] of [[190, 34, .34], [830, 26, .26], [1370, 34, .2], [2290, 48, .15], [3710, 80, .08]]) this.rings.add(pitch * tone, fade, loud * (.25 + .45 * clank), 0, from);
      return;
    }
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
    for (const k in want) { const quick = k === 'rush' ? (want[k] > now[k] ? 7 : 3) : k === 'plane' ? 4 : 9; now[k] += (want[k] - now[k]) * Math.min(1, time * quick); }
    const {move, rush, fizz, thick, side, glug, plane, jet, pitch, chug, throb, at} = now, runny = 1 - .6 * thick, stir = clamp(move * .8 + rush * .7, 0, 1.4);
    this.calm += (stir - this.calm) * Math.min(1, time * 2.2);                  // the pitch of the wash follows slowly: a quick sweep sounds like a scratched record
    this.froth += (fizz - this.froth) * Math.min(1, time * (fizz > this.froth ? 3.5 : 1.1));

    // small waves lapping: the wash is never quite steady
    if ((this.lapFor -= time) < 0) { this.lapFor = .12 + chance() * .34; this.lapTo = chance(); }
    this.lap += (this.lapTo - this.lap) * Math.min(1, time * 6);
    const swell = .55 + .45 * this.lap, deep = 760 + 980 * this.calm * (1.1 - .35 * thick) * (.85 + .25 * this.lap);
    this.wash[0].tune(deep, .7); this.wash[1].tune(deep * 1.07, .7); this.body.tune(820 + 420 * this.calm + 140 * this.lap, .9);
    const washLoud = .62 * Math.pow(stir, 1.1) * swell, bodyLoud = .8 * Math.pow(rush, 1.2) * swell;

    // bubbles in the slosh: more and bigger the harder it is stirred, and a big one now and then when the boat is under
    this.owed += time * (2.5 * Math.min(1, move * 6) + 150 * Math.pow(stir, 1.35) * runny + 16 * glug);
    while (this.owed > chance()) {
      this.owed -= 1; const big = glug > .5 && chance() < .4, small = chance(), size = big ? 4.5 + chance() * 4 : (1.4 + 5.2 * Math.pow(small, 2.6)) * (1 + .35 * thick);
      this.bubble(size, (big ? .08 : .018 + .036 * stir) * Math.pow(size / 4.3, .9) * Math.pow(chance(), 1.4), side);
    }
    rings.play(left, right);

    // the froth: a steady hiss, lower and fuller when there is a lot, and a sprinkle of tiny bubbles all about as loud as each other
    const {froth} = this; this.shimmer += (.88 + .24 * chance() - this.shimmer) * Math.min(1, time * 6);
    const hiss = .42 * Math.pow(froth, 1.15) * this.shimmer; for (const f of this.floor) f.tune(3000 - 900 * froth, .6); for (const f of this.roof) f.tune(8200 - 2200 * froth, .6);
    this.tinyOwed += time * 420 * Math.pow(froth, .8) * Math.min(1, froth * 12);
    while (this.tinyOwed > 1) { this.tinyOwed -= 1; this.tiny.add(2400 + 4200 * chance(), 260 + 300 * chance(), (.012 + .009 * chance()) * Math.min(1, .35 + froth), 0, noise() * .8); }
    this.tiny.play(left, right);
    const l = Math.min(1, 1 - side * .5), r = Math.min(1, 1 + side * .5);
    const spin = (jet > .5 ? 0 : pitch * (1 - .1 * at)) / rate, drone = plane * (jet > .5 ? .045 : .065);       // the pitch falls as it goes by
    for (let i = 0; i < n; i++) {
      const a = this.pink[0].next(), b = this.pink[1].next(); this.wash[0].run(a); this.wash[1].run(b); this.body.run(a);
      const mid = this.body.band * bodyLoud;
      let L = this.wash[0].low * washLoud + mid * l, R = this.wash[1].low * washLoud + mid * r;
      const [u, v] = this.under; u.run(L); v.run(R); L -= u.low + u.band; R -= v.low + v.band;       // a tank this small has no deep sound in it
      if (froth > .002) for (let k = 0; k < 2; k++) {       // noise with its bottom taken off, then its top softened
        const x = noise(), f = this.floor[k], g = this.roof[k]; f.run(x); g.run(x - f.low - f.band); if (k) R += g.low * hiss; else L += g.low * hiss;
      }
      if (drone > .0005) {                                 // a small engine, buzzing high enough for the speaker of a phone, or the rush of a jet
        this.turn = (this.turn + spin) % 1; this.beat = (this.beat + chug / rate) % 1;
        this.hum.run(jet > .5 ? a * 2.2 : (this.turn * 2 - 1) * (1 - throb + throb * Math.sin(this.beat * TAU)));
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
