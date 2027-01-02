// The music on the desk, and the sound of each toy as it is picked up. Runs on the browser's own sound thread, so it stands alone.
//
// The toys are the band: the lava lamp is the bass, the cradle keeps time, sand brushes along, the fidget block pops in the gaps and a wave comes in now
// and then, under a tune on a thumb piano. The tune is made up as it goes along from five notes that all sit well together, so it never repeats for long
// and never clashes. The players join in one by one.
//   music: 1 to play, 0 to stop. play: the folder of a toy that has been pressed, or something in the room. note: which letter, in semitones above the first, or how many flowers.
const TAU = Math.PI * 2;
let seed = 2463534242;
const noise = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2147483648 - 1; };       // -1 to 1
const chance = () => (noise() + 1) / 2;                                                                                          // 0 to 1
const pick = list => list[Math.floor(chance() * list.length) % list.length];
const pitchOf = note => 440 * Math.pow(2, (note - 69) / 12);                                                                     // notes are counted as on a piano, 60 in the middle

class Filter {                                  // after run(x), band is the part of the sound near its pitch, and low the part below it
  constructor(rate, pitch = 1000, sharp = 1) { this.rate = rate; this.p = this.q = this.low = this.band = 0; this.tune(pitch, sharp); }
  tune(pitch, sharp) { const g = Math.tan(Math.PI * Math.min(pitch / this.rate, .45)); this.g = g; this.k = 1 / sharp; this.a = 1 / (1 + g * (g + this.k)); }
  run(x) {
    const band = this.a * (this.p + this.g * (x - this.q)), low = this.q + this.g * band;
    this.p = 2 * band - this.p; this.q = 2 * low - this.q; this.low = low; this.band = band * this.k;
  }
}
class Rings {                                   // many short ringing notes at once
  constructor(rate, most) { this.rate = rate; this.notes = Array.from({length: most}, () => ({loud: 0})); this.next = 0; }
  // fade: how fast it dies away. side: -1 left to 1 right. bend: how far below its pitch it starts, as a share, and settle: how fast it gets there
  add(pitch, fade, loud, side = 0, bend = 0, settle = 20) {
    const note = this.notes[this.next = (this.next + 1) % this.notes.length];
    Object.assign(note, {pitch, fade, loud, bend, settle, x: 1, y: 0, begun: 0, left: loud * Math.min(1, 1 - side), right: loud * Math.min(1, 1 + side)});
  }
  play(left, right) {
    const n = left.length, time = n / this.rate;
    for (const note of this.notes) {
      if (!note.loud) continue;
      const turn = TAU * note.pitch * (1 - note.bend) / this.rate, die = Math.exp(-note.fade / this.rate), c = Math.cos(turn) * die, s = Math.sin(turn) * die, soft = 1 / (.002 * this.rate);
      let {x, y, begun} = note;
      for (let i = 0; i < n; i++) { const was = x; x = x * c - y * s; y = was * s + y * c; if (begun < 1) begun += soft; const v = y * Math.min(1, begun); left[i] += v * note.left; right[i] += v * note.right; }
      note.x = x; note.y = y; note.begun = begun; note.bend *= Math.exp(-note.settle * time); if (x * x + y * y < 1e-7) note.loud = 0;
    }
  }
}
class Room {                                    // a small soft echo, so that everybody is in the same place
  constructor(rate) { this.lines = [.0297, .0371, .0443, .0533].map(long => ({held: new Float32Array(Math.round(long * rate)), at: 0, dull: 0})); this.out = [0, 0, 0, 0]; }
  run(l, r) {
    const [a, b, c, d] = this.out, half = (a + b + c + d) * .5;
    this.lines.forEach((line, i) => { const x = (i % 2 ? r : l) + (this.out[i] - half) * .8; line.dull += (x - line.dull) * .42; const was = line.held[line.at]; line.held[line.at] = line.dull; line.at = (line.at + 1) % line.held.length; this.next4[i] = was; });
    [this.out, this.next4] = [this.next4, this.out]; this.left = (a + c) * .5; this.right = (b + d) * .5;
  }
  next4 = [0, 0, 0, 0]; left = 0; right = 0;
}
class Brush {                                   // a puff of soft hiss, for sand and waves
  constructor(rate, low, high) { this.rate = rate; this.floor = [new Filter(rate, low, .6), new Filter(rate, low, .6)]; this.roof = [new Filter(rate, high, .6), new Filter(rate, high, .6)]; this.now = 0; this.to = 0; this.rise = 40; this.fall = 20; }
  puff(loud, rise, fall) { this.to = Math.max(this.now, loud); this.rise = rise; this.fall = fall; }
  play(left, right) {
    if (this.to < 1e-4 && this.now < 1e-4) return;
    const up = this.rise / this.rate, down = Math.exp(-this.fall / this.rate), [f, g] = this.floor, [u, v] = this.roof;
    for (let i = 0; i < left.length; i++) {
      this.now += (this.to - this.now) * up; this.to *= down; const x = noise(), y = noise(); f.run(x); g.run(y); u.run(x - f.low - f.band); v.run(y - g.low - g.band);
      left[i] += u.low * this.now; right[i] += v.low * this.now;
    }
  }
}

// One to a bar: what the bass plays, and the soft notes held under everything
const CHORDS = [[53, [57, 60, 64]], [52, [55, 60, 64]], [50, [57, 60, 65]], [57, [55, 60, 64]], [53, [57, 60, 64]], [52, [55, 60, 64]], [55, [55, 60, 62]], [48, [55, 60, 64]]];
const SCALE = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
const RHYTHMS = [[0, 3, 6, 10], [0, 4, 6, 12], [2, 4, 8, 11], [0, 6, 8, 14], [0, 2, 4, 10], [0, 6, 12]], ENDS = [[0, 8], [0, 4], [0]];       // in sixteenths of a bar
// Who plays in each group of eight bars. After the last it goes back to the second.
const PLAYERS = [{tune: .8}, {tune: 1, lamp: 1}, {tune: 1, lamp: 1, cradle: 1, sand: .7}, {tune: 1, lamp: 1, cradle: 1, sand: 1, fidget: 1}, {tune: .55, sand: .5, wave: 1, cradle: .6}, {tune: 1, lamp: 1, cradle: 1, sand: 1, fidget: 1, pair: 1, wave: .7}];
// Things in the room. thump: wood on wood, lower for something heavier
const thump = (voice, pitch, loud) => { voice.dry.add(pitch, 34, loud, 0, -.25, 50); voice.dry.add(pitch * 2.7, 70, loud * .35); voice.sand.puff(loud * .12, 200, 45); };
const ROOM = {
  letter: (voice, note) => voice.thumb(72 + note, .26, note / 12 - .5),
  night: voice => [76, 72, 67, 64].forEach((note, i) => voice.at(i * .2, () => voice.thumb(note, .22 - i * .02, .3 - i * .2))),
  day: voice => [64, 67, 72, 76, 79].forEach((note, i) => voice.at(i * .11, () => voice.thumb(note, .2, i * .2 - .4))),
  lift: voice => voice.sand.puff(.05, 120, 30), slide: voice => voice.dry.add(430, 60, .07),
  book: voice => thump(voice, 185, .34), pot: voice => { thump(voice, 150, .3); voice.dry.add(1240, 40, .09); },
  flower: (voice, note) => { voice.sand.puff(.06, 60, 14); voice.at(.05, () => voice.thumb([72, 76, 79][note - 1] || 72, .2)); }, leaves: voice => voice.sand.puff(.13, 50, 9),
  mug: voice => { for (const [pitch, fade, loud] of [[1680, 14, .16], [2890, 20, .1], [4410, 30, .05]]) voice.rings.add(pitch, fade, loud); voice.at(.1, () => voice.wave.puff(.16, 8, 2.4)); },
  pencil: voice => { for (let i = 0; i < 12; i++) voice.at(i * .09, () => voice.dry.add(1350 + 250 * (i % 2), 130, .11 * Math.sin((i + 1) / 13 * Math.PI) + .02, .4)); }
};
const STEP = 60 / 74 / 4;                       // seconds in a sixteenth

export class Voice {
  constructor(rate) {
    this.rate = rate; this.rings = new Rings(rate, 120); this.dry = new Rings(rate, 40); this.room = new Room(rate); this.sand = new Brush(rate, 3600, 9000); this.wave = new Brush(rate, 500, 2600);
    this.music = 0; this.level = 0; this.step = 0; this.wait = 0; this.group = 0; this.later = []; this.clock = 0; this.pads = [[], []]; this.pad = 0;
  }
  hear({music, play, note = 0}) {
    if (music !== undefined) { if (music && !this.music && this.level < .01) { this.step = 0; this.group = 0; this.wait = .15; this.compose(); } this.music = music; }
    if (ROOM[play]) ROOM[play](this, note); else if (play) this.toy(play);
  }
  at(seconds, call) { this.later.push({when: this.clock + seconds, call}); }

  thumb(note, loud, side = 0) {                 // a metal tongue on a wooden box
    const pitch = pitchOf(note), fade = 2.1 * Math.pow(pitch / 400, .4);
    this.rings.add(pitch, fade, loud, side); this.rings.add(pitch * 2.005, fade * 2.2, loud * .3, side); this.rings.add(pitch * 5.42, fade * 7, loud * .17, side); this.dry.add(260, 90, loud * .25, side);
  }
  bloop(note, loud, side = 0) { this.rings.add(pitchOf(note), 5.5, loud, side, .38, 16); this.rings.add(pitchOf(note) * 2, 11, loud * .22, side, .38, 16); }
  tick(loud, side, high = 1) { for (const [pitch, fade, share] of [[3480, 90, .5], [4870, 75, .5], [7240, 80, .6]]) this.dry.add(pitch * high, fade, loud * share, side); }
  pop(loud, high, side) { this.dry.add(520 * high, 42, loud, side, -.5, 40); this.dry.add(1900 * high, 160, loud * .35, side); }

  compose() {                                   // a new tune for the next eight bars, out of two short ideas
    const idea = rhythm => { let at = 3 + Math.floor(chance() * 4); return rhythm.map(step => { const note = {step, at, loud: .7 + .3 * chance()}; at = Math.max(0, Math.min(SCALE.length - 1, at + pick([-2, -1, -1, 1, 1, 2, 3]))); return note; }); };
    const a = idea(pick(RHYTHMS)), b = idea(pick(RHYTHMS)), end = idea(pick(ENDS)), lift = by => a.map(note => ({...note, at: Math.min(SCALE.length - 1, Math.max(0, note.at + by))}));
    this.tune = [a, end, lift(pick([-1, 1])), pick([b, []]), a, end, b, pick([end, []])];
  }
  play16() {                                    // one sixteenth of a bar
    const bar = Math.floor(this.step / 16) % 8, s = this.step % 16, [bass, chord] = CHORDS[bar], who = PLAYERS[this.group], late = s % 2 ? STEP * .14 : 0, loose = () => late + chance() * .012;
    if (s === 0) { this.pad ^= 1; this.pads[this.pad] = chord.map(note => ({turn: TAU * pitchOf(note) / this.rate, at: chance() * TAU, other: chance() * TAU, slow: .1 + .15 * chance()})); }
    for (const note of this.tune[bar]) if (note.step === s && chance() < .96) {
      let key = SCALE[note.at]; if (s === 0) key = SCALE.filter(k => chord.some(c => (c - k) % 12 === 0)).sort((p, q) => Math.abs(p - key) - Math.abs(q - key))[0] || key;       // starts each bar on a note of the chord
      const side = (note.at / SCALE.length - .5) * .7, loud = .2 * note.loud * who.tune; this.at(loose(), () => this.thumb(key, loud, side));
      if (who.pair && s % 8 === 0) this.at(loose() + .02, () => this.thumb(SCALE[Math.max(0, note.at - 2)], loud * .6, -side));
    }
    if (who.lamp && (s === 0 || s === 10 && bar % 2 || s === 6 && bar === 3)) this.at(0, () => this.bloop(s === 10 ? bass + 7 : bass, .3 * who.lamp, -.1));
    if (who.cradle && s % 4 === 0) this.at(0, () => this.tick(.022 * who.cradle * (s % 8 ? 1 : .75), s % 8 ? .55 : -.55, s % 8 ? 1 : .94));        // there, and back
    if (who.sand && s % 4 === 2) this.at(late, () => this.sand.puff(.05 * who.sand * (.7 + .3 * chance()), 90, 26));
    if (who.sand && s % 8 === 4) this.at(0, () => this.sand.puff(.085 * who.sand, 60, 15));
    if (who.fidget && bar % 4 === 3 && [10, 12, 13, 14].includes(s)) this.at(late, () => this.pop(.07, 1 + (s - 10) * .09, .3));
    if (who.wave && s === 0 && bar % 4 === 0) this.at(0, () => this.wave.puff(.24 * who.wave, .8, .55));
    if (++this.step % 128 === 0) { this.group = this.group + 1 < PLAYERS.length ? this.group + 1 : 1; this.compose(); }
  }

  // The sound of a toy being picked up, and two notes that lift off with it
  toy(name) {
    const [, chord] = CHORDS[Math.floor(this.step / 16) % 8], high = chord[1] + 12; this.thumb(high, .2, -.2); this.at(.09, () => this.thumb(high + (high % 12 === 0 ? 7 : 5), .24, .2));
    if (name === 'blue-ocean') { this.wave.puff(.5, 14, 3); [0, .06, .11, .19, .25].forEach((t, i) => this.at(t, () => this.rings.add(420 + i * 130 + 60 * chance(), 22, .16, noise() * .5, .25, 9))); }
    else if (name === 'lava-lamp') { this.bloop(53, .42); this.at(.14, () => this.bloop(60, .34, .2)); }
    else if (name === 'fidget-block') [0, .07, .17].forEach((t, i) => this.at(t, () => this.pop(.22, 1 + i * .3, (i - 1) * .4)));
    else if (name === 'zen-garden') { this.sand.puff(.3, 30, 5); this.at(.1, () => { for (const [by, fade, loud] of [[1, 1.4, .13], [2.71, 2.2, .07], [5.1, 4, .03]]) this.rings.add(392 * by, fade, loud); }); }
    else if (name === 'newtons-cradle') [0, .13, .25].forEach((t, i) => this.at(t, () => this.tick(.16 * (1 - i * .25), i % 2 ? .6 : -.6, i % 2 ? 1.03 : 1)));
    else this.pop(.1, 1.2, 0);                                                                     // a button
  }

  play(left, right) {
    const n = left.length, time = n / this.rate; this.clock += time;
    this.level += (this.music - this.level) * Math.min(1, time * (this.music ? 2.5 : 5));
    if (this.music) { this.wait -= time; while (this.wait <= 0) { this.wait += STEP; this.play16(); } }
    if (this.later.length) { const due = this.later.filter(({when}) => when <= this.clock); if (due.length) { this.later = this.later.filter(({when}) => when > this.clock); for (const {call} of due) call(); } }
    this.rings.play(left, right); this.wave.play(left, right);
    this.pads.forEach((pad, k) => {
      for (const note of pad) { note.loud ??= 0; const to = k === this.pad ? this.level * .03 : 0, step = (to - note.loud) * Math.min(1, time * 1.1) / n;
        for (let i = 0; i < n; i++) {
          note.loud += step; note.at += note.turn; note.other += note.turn * 1.0035; const a = Math.sin(note.at), b = Math.sin(note.other);
          left[i] += (a + b * .4 + a * b * .25) * note.loud; right[i] += (b + a * .4 + a * b * .25) * note.loud;
        }
        note.at %= TAU; note.other %= TAU;
      }
    });
    for (let i = 0; i < n; i++) { this.room.run(left[i] * .32, right[i] * .32); left[i] += this.room.left * .8; right[i] += this.room.right * .8; }
    this.dry.play(left, right); this.sand.play(left, right);
    for (let i = 0; i < n; i++) { left[i] = Math.tanh(left[i]); right[i] = Math.tanh(right[i]); }
  }
}

if (globalThis.registerProcessor) registerProcessor('voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.voice = new Voice(sampleRate); this.port.onmessage = ({data}) => this.voice.hear(data); }
  process(_, [[left, right = left]]) { left.fill(0); if (right !== left) right.fill(0); this.voice.play(left, right); return true; }
});
