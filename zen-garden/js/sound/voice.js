// The sound of the garden. Runs on the browser's own sound thread, so it stands alone: speaker.js sends it a few numbers every
// frame, worked out in listen.js.
//
// Sand is a crowd of grains knocking together, so a stroke is made of thousands of tiny ticks through a filter, not a steady hiss.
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
// pitch and spread of the grains, how many, how loud, and how much low rumble goes with them
const TOOLS = {
  'wide-rake': {pitch: 2300, sharp: .9, grains: 1, loud: 1, low: .25}, 'fine-rake': {pitch: 3600, sharp: 1, grains: 1.3, loud: .8, low: .1}, stick: {pitch: 1700, sharp: 1.5, grains: .45, loud: .75, low: .3},
  board: {pitch: 1150, sharp: .6, grains: 1.7, loud: .8, low: .45}, ball: {pitch: 750, sharp: .8, grains: .6, loud: .9, low: 1}
};
export class Voice {
  constructor(rate) {
    this.rate = rate; this.want = {speed: 0, side: 0, wind: 0}; this.now = {speed: 0, side: 0, wind: 0}; this.tool = TOOLS['wide-rake'];
    this.pink = new Pink(); this.grit = [new Filter(rate, 2300, 1), new Filter(rate, 2300, 1)]; this.top = [new Filter(rate, 9200, .7), new Filter(rate, 9200, .7)]; this.low = new Filter(rate, 260, .9);
    this.air = [new Filter(rate, 500, 1.6), new Filter(rate, 560, 1.6)]; this.rings = new Rings(rate, 24); this.clump = 1; this.clumpTo = 1; this.clumpFor = 0; this.gust = 0; this.patch = 0;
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
    this.patch *= Math.exp(-time * 13); this.gust += time;
    // sand is uneven, so the rasp comes and goes a little
    if ((this.clumpFor -= time) < 0) { this.clumpFor = .02 + chance() * .09; this.clumpTo = .55 + .75 * chance(); }
    this.clump += (this.clumpTo - this.clump) * Math.min(1, time * 40);
    this.rings.play(left, right);
    const speed = Math.max(now.speed, this.patch), {side, wind} = now, quick = Math.pow(speed, .6), loud = quick * this.clump * tool.loud * 1.1, l = Math.min(1, 1 - side * .6), r = Math.min(1, 1 + side * .6);
    const pitch = tool.pitch * (1.12 + .78 * quick); for (const f of this.grit) f.tune(pitch, tool.sharp); this.low.tune(290 + 290 * quick, .9);
    const often = Math.min(.5, (500 + 9000 * speed) * tool.grains / rate), blow = wind * .10 * (.7 + .3 * Math.sin(this.gust * 1.7)); this.air[0].tune(430 + 170 * Math.sin(this.gust * .9), 1.6); this.air[1].tune(480 + 170 * Math.sin(this.gust * .9 + .5), 1.6);
    const even = 1 / Math.sqrt(often * 40 + .6);           // more grains, each one quieter
    for (let i = 0; i < n; i++) {
      const a = this.pink.next(), grain = () => chance() < often ? noise() * Math.min(5, .5 * Math.pow(chance() + .01, -.5)) * even * 2.4 : 0;
      let L = 0, R = 0;
      if (loud > .001) {
        const both = grain(), x = both + grain() * .6, y = both + grain() * .6;
        this.grit[0].run(x); this.grit[1].run(y); this.top[0].run(x); this.top[1].run(y); this.low.run(a);
        const under = this.low.low * tool.low * .4;
        L = (this.grit[0].band + this.top[0].band * .32 + under) * loud * l; R = (this.grit[1].band + this.top[1].band * .32 + under) * loud * r;
      }
      if (blow > .0005) { const b = this.pink.next(); this.air[0].run(a); this.air[1].run(b); L += this.air[0].band * blow * 2; R += this.air[1].band * blow * 2; }
      left[i] = Math.tanh(left[i] + L * .55); right[i] = Math.tanh(right[i] + R * .55);
    }
  }
}

if (globalThis.registerProcessor) registerProcessor('voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.voice = new Voice(sampleRate); this.port.onmessage = e => this.voice.hear(e.data); }
  process(_, [[left, right]]) { this.voice.play(left, right || new Float32Array(left.length)); return true; }
});
