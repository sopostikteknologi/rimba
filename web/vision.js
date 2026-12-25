// Pengenal gerak badan. Semua diproses di perangkat ini; gambar kamera tidak pernah dikirim atau disimpan.
// Mesin: MediaPipe Pose Landmarker dari Google (lisensi Apache 2.0), berkasnya di folder gerak/.
// Cadangan bila mesin itu tidak jalan: peta gerak antar-frame (posisi dan tenaga gerak saja).
function visionWorker() {
  let L = null, np = 1, prev = null, mhi = null, GW = 0, GH = 0, lastT = 0;
  const IDS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
  async function init(m) {
    const real = self.fetch; self.fetch = function (u) { return String(u).indexOf('mesin.wasm') >= 0 ? Promise.resolve(new Response(m.wasm, { headers: { 'Content-Type': 'application/wasm' } })) : real.apply(self, arguments); };
    np = m.n; L = await self.exports.PoseLandmarker.createFromOptions({ wasmLoaderPath: '', wasmBinaryPath: 'mesin.wasm' }, { baseOptions: { modelAssetBuffer: new Uint8Array(m.model), delegate: 'CPU' }, runningMode: 'VIDEO', numPoses: np, minPoseDetectionConfidence: .5, minTrackingConfidence: .5, canvas: new OffscreenCanvas(16, 16) });
    self.postMessage({ ready: true });
  }
  function motion(a, w, h, n, dt) {
    const B = 8, gw = (w / B) | 0, gh = (h / B) | 0, cur = new Float32Array(gw * gh); let mean = 0;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let s = 0; for (let j = 1; j < B; j += 2) for (let i = 1; i < B; i += 2) { const q = ((y * B + j) * w + x * B + i) * 4; s += (a[q] * 77 + a[q + 1] * 150 + a[q + 2] * 29) >> 8; } cur[y * gw + x] = s / 16; mean += s / 16; }
    mean /= gw * gh; if (GW !== gw || GH !== gh) { prev = null; GW = gw; GH = gh; mhi = new Float32Array(gw * gh); }
    const res = []; for (let k = 0; k < n; k++) res.push({ e: 0, x: 0, m: 0 });
    if (prev) {
      const dm = mean - prev.mean; let tot = 0;
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x, on = Math.abs(cur[i] - prev.c[i] - dm) > 9 ? 1 : 0; tot += on; mhi[i] = Math.max(on, mhi[i] * Math.exp(-dt / .45)); const mx = gw - 1 - x, R = res[n > 1 && mx >= gw / 2 ? 1 : 0], v = mhi[i] > .15 ? mhi[i] : 0; R.e += on; R.x += v * (mx + .5); R.m += v; }
      const flash = tot > gw * gh * .75; res.forEach(R => { R.e = flash ? 0 : R.e / (gw * gh); R.x = R.m > 4 && !flash ? R.x / (R.m * gw) : -1; });
    } else res.forEach(R => R.x = -1);
    prev = { c: cur, mean: mean }; return res;
  }
  self.onmessage = async function (ev) {
    const m = ev.data;
    if (m.init) { try { await init(m); } catch (e) { L = null; self.postMessage({ fail: String(e && e.message || e) }); } return; }
    if (m.bmp) {
      const ts = Math.max(lastT + 1, Math.round(m.t * 1000)); lastT = ts; let out = [];
      try { if (m.n !== np) { np = m.n; await L.setOptions({ numPoses: np }); } const r = L.detectForVideo(m.bmp, ts); out = r.landmarks.map((q, i) => ({ p: IDS.map(k => [1 - q[k].x, q[k].y, q[k].visibility === undefined ? 1 : q[k].visibility]), w: IDS.map(k => { const z = r.worldLandmarks[i][k]; return [z.x, z.y, z.z]; }) })); r.close && r.close(); } catch (e) { self.postMessage({ fail: String(e && e.message || e) }); L = null; }
      const asp = m.bmp.width / m.bmp.height; m.bmp.close(); self.postMessage({ t: m.t, asp: asp, poses: out }); return;
    }
    self.postMessage({ t: m.t, asp: m.w / m.h, m: motion(new Uint8ClampedArray(m.buf), m.w, m.h, m.n, m.dt) });
  };
}

// Mengubah titik sendi menjadi niat pemain. Semua jarak dibagi panjang badan, jadi balita dan orang dewasa terbaca sama.
// Indeks titik: 0 hidung, 1-2 bahu, 3-4 siku, 5-6 pergelangan, 7-8 pinggul, 9-10 lutut, 11-12 tumit (ganjil = sisi kiri pemain, tampil di kiri layar).
function Tracker(n) { this.setN(n || 1); }
Tracker.prototype.setN = function (n) { this.n = n; this.p = []; for (let i = 0; i < n; i++) this.p.push({ x: 0, j: 0, h: 0, d: 0, e: 0, m: 0, tilt: 0, s: 0, sv: 0, sx: 0, sy: 0, ss: 1, ts: -9, W: [[], []], a: null, l: null, c: null, U: .2, b: null, armed: true, tj: -9, th: -9, seen: -9, act: -9, slow: 0, hist: [], arm: [[], []], old: null, pts: null }); };
Tracker.prototype.update = function (r) {
  const t = r.t, n = this.n, dt = Math.min(.25, Math.max(.01, t - (this.t || t - .05))), A = r.asp; this.t = t;
  const dist = (a, b) => Math.hypot((a[0] - b[0]) * A, a[1] - b[1]), mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const cand = (r.poses || []).filter(q => q.p[1][2] > .4 && q.p[2][2] > .4).map(q => { const s = mid(q.p[1], q.p[2]), h = mid(q.p[7], q.p[8]), hv = Math.min(q.p[7][2], q.p[8][2]), sw = dist(q.p[1], q.p[2]); return { q: q, s: s, U: Math.max(.03, hv > .5 ? dist(s, h) : sw * 1.35), used: 0 }; });
  for (let i = 0; i < n; i++) {
    const P = this.p[i], cx = n > 1 ? (i ? .73 : .27) : .5, half = n > 1 ? .17 : .27; let C = null, bs = -1;
    cand.forEach(c => { if (c.used || (n > 1 && (i ? c.s[0] < .5 : c.s[0] >= .5))) return; const near = P.c && t - P.seen < 1.2 ? Math.exp(-dist(c.s, P.c) / (P.U * 1.5)) + .15 : 1, sc = c.U * near; if (sc > bs) { bs = sc; C = c; } });
    let tx = null, e = 0;
    if (C) {
      C.used = 1; const q = C.q.p, w = C.q.w; if (t - P.seen > 1 || P.b === null) { P.b = C.s[1]; P.hist = []; P.U = C.U; P.old = null; P.arm = [[], []]; P.W = [[], []]; }
      P.U += (C.U - P.U) * (1 - Math.exp(-dt / .4)); const U = P.U; P.c = C.s; P.seen = P.act = t; P.m = 2; P.pts = q; tx = (C.s[0] - cx) / half;
      // lompat dan jongkok: naik turunnya bahu terhadap posisi berdiri
      const rise = (P.b - C.s[1]) / U; P.hist.push([t, C.s[1]]); while (P.hist.length > 2 && t - P.hist[0][0] > .4) P.hist.shift(); const low = Math.max.apply(null, P.hist.map(k => k[1])), vel = (low - C.s[1]) / U;
      P.b += (C.s[1] - P.b) * (1 - Math.exp(-dt / (Math.abs(rise) < .14 ? .8 : P.d ? 14 : 5)));
      if (P.d) { P.dd = (P.dd || 0) + dt; P.td = t; } else if (t - (P.td || -9) > .5) P.dd = 0;
      if (P.armed && rise > .18 && vel > .17 && !(P.dd > .5)) { P.j++; P.armed = false; P.tj = t; } if (!P.armed && (rise < .1 || t - P.tj > 1.1)) P.armed = true; P.d = rise < -.4 ? 1 : 0;
      P.tilt = Math.max(-.6, Math.min(.6, C.q.p[7][2] > .5 ? ((C.s[0] - (q[7][0] + q[8][0]) / 2) * A) / U : 0));
      // lengan dan kaki relatif terhadap bahu dan pinggul
      const rel = (a, b) => [(q[b][0] - q[a][0]) * A / U, (q[b][1] - q[a][1]) / U], arm = [], leg = []; let legs = true;
      [0, 1].forEach(s => { const vis = q[5 + s][2] > .35; const el = rel(1 + s, 3 + s), wr = vis ? rel(1 + s, 5 + s) : [el[0] * 1.8, el[1] * 1.8]; arm.push(el[0], el[1], wr[0], wr[1]); if (q[9 + s][2] < .5 || q[11 + s][2] < .5) legs = false; const kn = rel(7 + s, 9 + s), an = rel(7 + s, 11 + s); leg.push(kn[0], kn[1], an[0], an[1]);
        // ayunan raket: kecepatan pergelangan terhadap bahu, dalam panjang badan per detik
        const G = P.W[s]; G.push([t, wr[0], wr[1]]); while (G.length > 2 && t - G[0][0] > .17) G.shift();
        if (vis && G.length > 1 && t - G[0][0] > .03) { const D = t - G[0][0], vx = (wr[0] - G[0][1]) / D, vy = (wr[1] - G[0][2]) / D, v = Math.hypot(vx, vy); if (v > 3.4 && t - P.ts > .42) { P.s++; P.ts = t; P.sv = v; P.sx = vx / v; P.sy = vy / v; P.ss = s; } else if (t - P.ts < .2 && s === P.ss && v > P.sv) { P.sv = v; P.sx = vx / v; P.sy = vy / v; } }
        // pukulan: siku yang tertekuk cepat menjadi lurus (juga ke arah kamera), atau tangan melesat menjauhi bahu
        const S = w[1 + s], E = w[3 + s], W = w[5 + s], a = [S[0] - E[0], S[1] - E[1], S[2] - E[2]], b = [W[0] - E[0], W[1] - E[1], W[2] - E[2]], ang = Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(a[0], a[1], a[2]) * Math.hypot(b[0], b[1], b[2]) + 1e-6)))) * 57.3;
        const H = P.arm[s]; H.push({ t: t, ang: ang, x: wr[0], y: wr[1] }); while (H.length > 2 && t - H[0].t > .34) H.shift(); const mn = Math.min.apply(null, H.map(k => k.ang)), f = H[0], mv = Math.hypot(wr[0] - f.x, wr[1] - f.y), out = Math.hypot(wr[0], wr[1]) - Math.hypot(f.x, f.y);
        if (vis && t - P.th > .38 && H.length > 2 && ((ang - mn > 42 && ang > 118 && wr[1] < .75) || (mv > .85 && out > .3 && wr[1] < .6))) { P.h++; P.th = t; P.hs = s; if (t - P.ts > .42) { P.s++; P.ts = t; P.sv = 4; P.sx = P.sy = 0; P.ss = s; } } });
      P.a = arm; P.l = legs ? leg : null;
      if (P.old) { let v = 0, k = 0; [[1, 1], [2, 1], [5, 1], [6, 1], [11, .8], [12, .8]].forEach(z => { if (q[z[0]][2] > .4 && P.old[z[0]][2] > .4) { v += dist(q[z[0]], P.old[z[0]]) / U / dt * z[1]; k++; } }); e = k ? Math.min(1, Math.max(0, v / k - .12) / 1.7) : 0; } P.old = q;
    } else if (r.m) {
      const M = r.m[i] || { e: 0, x: -1 }; e = Math.min(1, M.e / (.12 / n)); P.d = 0; P.a = P.l = null; P.tilt = 0; if (e > .12) { P.act = t; P.m = 1; } if (M.x >= 0 && e > .05) tx = (M.x - cx) / (half * .9);
      P.slow += (e - P.slow) * (1 - Math.exp(-dt / 2)); if (e > .7 && e > P.slow * 2 && t - P.tj > .9) { P.j++; P.h++; P.s++; P.sv = 4; P.sx = P.sy = 0; P.tj = P.ts = t; } if (t - P.act > 4) P.m = 0;
    } else if (t - P.seen > .7) { P.m = 0; P.d = 0; P.a = P.l = P.pts = null; }
    P.e += (e - P.e) * (1 - Math.exp(-dt / (e > P.e ? .09 : .3)));
    if (tx !== null) { tx = Math.max(-1, Math.min(1, tx)); P.x += (tx - P.x) * (1 - Math.exp(-dt / (P.m === 2 ? .05 : .2))); }
  }
  return this.state();
};
Tracker.prototype.state = function () { const f = v => Math.round(v * 100) / 100; return this.p.map(P => ({ x: Math.round(P.x * 1000) / 1000, j: P.j, h: P.h, d: P.d, e: f(P.e), m: P.m, s: P.s, sv: f(P.sv), sx: f(P.sx), sy: f(P.sy), ss: P.ss, t: f(P.tilt), a: P.a && P.a.map(f), l: P.l && P.l.map(f) })); };

const Camera = {
  on: false, video: null, worker: null, busy: false, pose: false, failed: '', tracker: new Tracker(1), cb: null, prog: null,
  get: async function (url, total, add) { // unduh dengan kemajuan nyata
    const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); if (!r.body || !r.body.getReader) { const b = await r.arrayBuffer(); add(b.byteLength); return b; }
    const rd = r.body.getReader(), parts = []; let n = 0; for (; ;) { const c = await rd.read(); if (c.done) break; parts.push(c.value); n += c.value.length; add(c.value.length); } const o = new Uint8Array(n); let p = 0; parts.forEach(c => { o.set(c, p); p += c.length; }); return o.buffer;
  },
  load: function () { // dipanggil sekali; mulai mengunduh sebelum kamera menyala
    if (this.loading) return this.loading; let done = 0; const all = 17620000, add = n => { done += n; if (this.prog) this.prog(Math.min(.99, done / all)); };
    this.loading = Promise.all([this.get('gerak/mesin.js', 0, add), this.get('gerak/mesin-wasm.js', 0, add), this.get('gerak/mesin.wasm', 0, add), this.get('gerak/pose.json', 0, add)]).then(f => {
      const dec = new TextDecoder(); this.boot('self.exports={};\n' + dec.decode(f[0]) + '\n;' + dec.decode(f[1]) + '\n;'); const t = atob(JSON.parse(dec.decode(f[3])).b64), m = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) m[i] = t.charCodeAt(i);
      this.worker.postMessage({ init: true, wasm: f[2], model: m.buffer, n: this.tracker.n }, [f[2], m.buffer]);
    }).catch(e => { this.fail(e); }); return this.loading;
  },
  boot: function (pre) {
    if (this.worker) this.worker.terminate(); this.worker = new Worker(URL.createObjectURL(new Blob([pre + '(' + visionWorker.toString() + ')()'], { type: 'text/javascript' }))); this.busy = false;
    this.worker.onmessage = e => { const d = e.data; if (d.ready) { this.pose = true; if (this.prog) this.prog(1); return; } if (d.fail) { this.fail(d.fail); return; } this.busy = false; const s = this.tracker.update(d); if (this.cb) this.cb(s); };
    this.worker.onerror = e => { this.fail(e.message); };
  },
  fail: function (e) { if (this.failed) return; this.failed = String(e && e.message || e); console.warn('Pelacak badan tidak jalan, memakai peta gerak:', this.failed); this.pose = false; this.boot(''); if (this.prog) this.prog(1); },
  start: async function (video) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: 'NotFoundError' };
    const st = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
    this.stream = st; this.video = video; video.srcObject = st; video.muted = true; video.playsInline = true; await video.play(); this.load();
    this.on = true; this.cv = document.createElement('canvas'); this.g = this.cv.getContext('2d', { willReadFrequently: true }); this.pt = 0; clearTimeout(this.timer); this.loop();
  },
  loop: async function () {
    if (!this.on) return; const v = this.video, now = performance.now() / 1000;
    if ((this.pose || this.failed) && this.worker && !this.busy && v.videoWidth && now - this.pt > .03) {
      const dt = now - this.pt; this.pt = now; this.busy = true; this.since = now;
      try {
        if (this.pose) { const b = await createImageBitmap(v); this.worker.postMessage({ bmp: b, t: now, n: this.tracker.n }, [b]); }
        else { const k = Math.min(1, Math.sqrt(150000 / (v.videoWidth * v.videoHeight))), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } this.g.drawImage(v, 0, 0, w, h); const im = this.g.getImageData(0, 0, w, h); this.worker.postMessage({ buf: im.data.buffer, w: w, h: h, t: now, dt: dt, n: this.tracker.n }, [im.data.buffer]); }
      } catch (e) { this.busy = false; }
    }
    this.timer = setTimeout(() => this.loop(), 8);
  },
  stop: function () { this.on = false; clearTimeout(this.timer); if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = null; }
};
