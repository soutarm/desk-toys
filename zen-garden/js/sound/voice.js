// The sound of the garden. Runs on the browser's own sound thread, so it stands alone: speaker.js sends it a few numbers every
// frame, worked out in listen.js.
//
// Sand running past a tool is so many grains that they blur into a soft hiss, made the same way as the froth in Blue Ocean. What makes it
// soft is that it is even: no grain stands out, and nothing starts, stops or changes pitch suddenly.
//   speed: how fast the tool moves through the sand, 0 to 1. tool: which one, as below. side: where it is, -1 to 1.
//   wind: the breeze that smooths the sand, 0 to 1. down: a tool was set down. thud, scrape: a rock was put down or lifted, and its size, 0 to 1.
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
// floor, roof: the hiss lies between these pitches. grains: how many fine ones are heard on top, loud: how loud, low: how much soft rumble goes with it
const TOOLS = {
  'wide-rake': {floor: 2500, roof: 6800, grains: 1, loud: 1, low: .25}, 'fine-rake': {floor: 3300, roof: 8600, grains: 1.3, loud: .95, low: .1}, stick: {floor: 2100, roof: 5600, grains: .5, loud: .8, low: .3},
  board: {floor: 1500, roof: 5000, grains: .8, loud: .8, low: .45}, ball: {floor: 1100, roof: 3600, grains: .4, loud: .85, low: 1}
};
export class Voice {
  constructor(rate) {
    this.rate = rate; this.want = {speed: 0, side: 0, wind: 0}; this.now = {speed: 0, side: 0, wind: 0}; this.tool = TOOLS['wide-rake'];
    this.pink = new Pink(); this.floor = [new Filter(rate, 2500, .6), new Filter(rate, 2500, .6)]; this.roof = [new Filter(rate, 6800, .6), new Filter(rate, 6800, .6)]; this.low = new Filter(rate, 260, .9);
    this.air = [new Filter(rate, 500, 1.6), new Filter(rate, 560, 1.6)]; this.rings = new Rings(rate, 24); this.shape = {...this.tool}; this.stroke = 0; this.shimmer = 1; this.owed = 0; this.tiny = new Rings(rate, 48); this.gust = 0; this.patch = 0;
  }
  hear(news) {
    for (const k in this.want) if (k in news) this.want[k] = news[k];
    if (news.tool) this.tool = TOOLS[news.tool] || this.tool;
    const {side = 0} = news;
    if (news.down) this.patch = Math.max(this.patch, .35);
    if (news.scrape) this.patch = Math.max(this.patch, .3 + .5 * news.scrape);
    if (news.thud) {                                       // a dull weight landing, and the sand it pushes out
      const size = news.thud; this.rings.add(150 - 60 * size, 16, .34 + .3 * size, -2.5, side); this.rings.add(310 - 110 * size, 34, .2, -2, side); this.patch = Math.max(this.patch, .5 + .4 * size);
    }
  }
  play(left, right) {
    const {rate, want, now, tool} = this, n = left.length, time = n / rate;
    for (const k in want) now[k] += (want[k] - now[k]) * Math.min(1, time * (k === 'wind' ? 1.5 : 16));
    this.patch *= Math.exp(-time * 7); this.gust += time;
    for (const k in this.shape) this.shape[k] += (tool[k] - this.shape[k]) * Math.min(1, time * 8);       // one tool melts into the next
    const speed = Math.max(now.speed, this.patch); this.stroke += (speed - this.stroke) * Math.min(1, time * (speed > this.stroke ? 9 : 4.5));
    this.shimmer += (.9 + .2 * chance() - this.shimmer) * Math.min(1, time * 6);
    this.rings.play(left, right);
    const {stroke, shape} = this, {side, wind} = now, hiss = .5 * Math.pow(stroke, .75) * shape.loud * this.shimmer, l = Math.min(1, 1 - side * .5), r = Math.min(1, 1 + side * .5);
    // a brisk stroke is a little brighter
    for (const f of this.floor) f.tune(shape.floor * (.88 + .24 * stroke), .6); for (const f of this.roof) f.tune(shape.roof * (.85 + .3 * stroke), .6); this.low.tune(290 + 200 * stroke, .9);
    this.owed += time * 420 * shape.grains * Math.pow(stroke, .8) * Math.min(1, stroke * 12);
    while (this.owed > 1) { this.owed -= 1; this.tiny.add(shape.floor * (1 + 1.5 * chance()), 420 + 400 * chance(), (.009 + .007 * chance()) * Math.min(1, .35 + stroke), 0, clamp(side * .5 + noise() * .6, -1, 1)); }
    this.tiny.play(left, right);
    const blow = wind * .10 * (.7 + .3 * Math.sin(this.gust * 1.7)); this.air[0].tune(430 + 170 * Math.sin(this.gust * .9), 1.6); this.air[1].tune(480 + 170 * Math.sin(this.gust * .9 + .5), 1.6);
    for (let i = 0; i < n; i++) {
      const a = this.pink.next(); let L = 0, R = 0;
      if (stroke > .002) {                                 // noise with its bottom taken off, then its top softened
        const x = noise(), y = noise(), [f, g] = this.floor, [u, v] = this.roof; f.run(x); g.run(y); u.run(x - f.low - f.band); v.run(y - g.low - g.band); this.low.run(a);
        const under = this.low.low * shape.low * .5; L = (u.low + under) * hiss * l; R = (v.low + under) * hiss * r;
      }
      if (blow > .0005) { const b = this.pink.next(); this.air[0].run(a); this.air[1].run(b); L += this.air[0].band * blow * 1.1; R += this.air[1].band * blow * 1.1; }
      left[i] = Math.tanh(left[i] + L); right[i] = Math.tanh(right[i] + R);
    }
  }
}

if (globalThis.registerProcessor) registerProcessor('voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.voice = new Voice(sampleRate); this.port.onmessage = e => this.voice.hear(e.data); }
  process(_, [[left, right]]) { this.voice.play(left, right || new Float32Array(left.length)); return true; }
});
