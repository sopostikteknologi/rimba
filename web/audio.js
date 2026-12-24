// Musik dan efek suara dibuat langsung dengan Web Audio; semua melodinya orisinal.
const Snd = {
  ctx: null, on: true, song: null, step: 0, next: 0,
  init: function () { if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; this.ctx = new A(); this.out = this.ctx.createGain(); this.out.gain.value = .7; const c = this.ctx.createDynamicsCompressor(); this.out.connect(c); c.connect(this.ctx.destination); this.mus = this.ctx.createGain(); this.mus.gain.value = .5; this.mus.connect(this.out); setInterval(() => this.tick(), 60); } if (this.ctx.state === 'suspended') this.ctx.resume(); },
  set: function (v) { this.on = v; if (this.out) this.out.gain.value = v ? .7 : 0; if (!v && window.speechSynthesis) speechSynthesis.cancel(); },
  note: function (m, t, d, v, type, dest) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = 440 * Math.pow(2, (m - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(dest || this.out); o.start(t); o.stop(t + d + .03); return o; },
  mar: function (m, t, v) { this.note(m, t, .5, v, 'sine', this.mus); this.note(m + 24, t, .12, v * .3, 'sine', this.mus); },
  noise: function (t, d, f, v, dest) { const c = this.ctx; if (!this.nb) { this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = this.nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(dest || this.out); s.start(t, Math.random() * .5); s.stop(t + d); },
  fx: function (k, a) {
    if (!this.ctx || !this.on) return; const t = this.ctx.currentTime, P = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    if (k === 'pick') { const m = 72 + P[(a || 0) % 10]; this.note(m, t, .22, .22); this.note(m + 12, t + .05, .2, .12); }
    if (k === 'jump') { const o = this.note(55, t, .3, .16, 'triangle'); o.frequency.exponentialRampToValueAtTime(620, t + .22); }
    if (k === 'duck') { const o = this.note(67, t, .24, .13, 'triangle'); o.frequency.exponentialRampToValueAtTime(150, t + .2); }
    if (k === 'bump') { const o = this.note(50, t, .4, .3, 'triangle'); o.frequency.exponentialRampToValueAtTime(60, t + .3); this.noise(t, .15, 400, .3); }
    if (k === 'hit') this.noise(t, .12, 900, .16);
    if (k === 'smash') { this.noise(t, .35, 2600, .5); this.noise(t, .18, 500, .4); const o = this.note(48, t, .25, .3, 'triangle'); o.frequency.exponentialRampToValueAtTime(50, t + .2); }
    if (k === 'good') [76, 79, 84].forEach((m, i) => this.note(m, t + i * .07, .3, .15));
    if (k === 'win') [67, 71, 74, 79, 83, 86, 91].forEach((m, i) => { this.note(m, t + i * .09, .6, .16); this.note(m - 12, t + i * .09, .5, .08, 'triangle'); });
    if (k === 'tick') this.note(84, t, .1, .14, 'triangle');
    if (k === 'stop') { this.note(60, t, .5, .2, 'triangle'); this.note(66, t, .5, .14, 'triangle'); }
    if (k === 'gold') [84, 88, 91, 96].forEach((m, i) => this.note(m, t + i * .05, .5, .14));
  },
  songs: { // langkah 1/8; angka = derajat tangga nada pentatonik, . = kosong
    pagi: { bpm: 112, root: 60, sc: [0, 2, 4, 7, 9], mel: '0.2.43.2|4.5.7...|7.65.43.|2.3.0...|0.2.45.4|7.8.9.7.|5.43.24.|3.2.0...', bas: [0, 0, 3, 0, 0, 5, 7, 0] },
    senja: { bpm: 96, root: 57, sc: [0, 3, 5, 7, 10], mel: '5...43..|2.3.5...|7..65.3.|4.......|5...78..|7.5.3...|2..34.2.|0.......', bas: [0, 5, 3, 7, 0, 5, 7, 0] },
    malam: { bpm: 88, root: 62, sc: [0, 2, 3, 7, 9], mel: '7...5...|4..2....|3...5.7.|8.......|7...9...|8..5....|4.3.2...|0.......', bas: [0, 5, 3, 7, 0, 5, 7, 0] },
    pesta: { bpm: 132, root: 60, sc: [0, 2, 4, 7, 9], mel: '7.77.5.7|9..7.5..|4.44.2.4|5..4.2..|7.77.9.7|8..9.7..|5.45.42.|0.0.0...', bas: [0, 0, 5, 5, 0, 7, 5, 0], drum: 1 }
  },
  play: function (n) { if (this.song === n) return; this.song = n; this.step = 0; if (this.ctx) this.next = this.ctx.currentTime + .08; },
  tick: function () {
    if (!this.song || !this.ctx || !this.on || document.hidden) return; const s = this.songs[this.song], d = 60 / s.bpm / 2; if (this.next < this.ctx.currentTime - .5) this.next = this.ctx.currentTime + .05;
    while (this.next < this.ctx.currentTime + .22) {
      const bars = s.mel.split('|'), i = this.step % 64, ch = bars[i >> 3][i % 8], t = this.next, dg = x => s.root + s.sc[x % 5] + 12 * Math.floor(x / 5), b = s.bas[i >> 3];
      if (ch !== '.') this.mar(dg(+ch) + 12, t, .3); if (i % 8 === 0 || i % 8 === 5) this.note(s.root - 24 + b, t, .5, .42, 'triangle', this.mus); if (i % 4 === 2) { this.mar(s.root + b, t, .12); this.mar(s.root + b + 7, t, .1); }
      this.noise(t, .05, 6500, i % 2 ? .07 : .035, this.mus); if (s.drum) { if (i % 4 === 0) { const o = this.note(40, t, .2, .7, 'sine', this.mus); o.frequency.exponentialRampToValueAtTime(42, t + .15); } if (i % 4 === 2) this.noise(t, .12, 1800, .35, this.mus); }
      this.step++; this.next += d;
    }
  },
  voice: null,
  say: function (txt) { // hanya bicara bila perangkat punya suara Indonesia/Melayu
    if (!this.on || !window.speechSynthesis) return; try { if (!this.voice) { const v = speechSynthesis.getVoices(); this.voice = v.find(q => /^(id|in)([-_]|$)/i.test(q.lang)) || v.find(q => /^ms/i.test(q.lang)); } if (!this.voice) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.voice = this.voice; u.lang = this.voice.lang; u.pitch = 1.25; u.rate = .98; speechSynthesis.speak(u); } catch (e) { }
  }
};
