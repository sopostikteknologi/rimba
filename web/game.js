{
const $ = i => document.getElementById(i), cv = $('c'), g = cv.getContext('2d'), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
const show = (id, v) => { v ? $(id).removeAttribute('hidden') : $(id).setAttribute('hidden', ''); };
const store = { get: (k, d) => { try { const v = localStorage.getItem('rimba.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('rimba.' + k, JSON.stringify(v)); } catch (e) { } } };
const opt = { lvl: store.get('lvl', 0), np: store.get('np', 1), chap: store.get('chap', '0123') };

// ---- Aturan tiap tingkat ----
const LV = [
  { name: 'Ceria', v: 5.2, acc: 0, len: 42, gap: 3.4, reach: .95, air: 1.0, grace: .4, obs: 7.5, cue: 1.9, assist: true, need: 5 },
  { name: 'Jagoan', v: 7.6, acc: .035, len: 50, gap: 2.9, reach: .74, air: .85, grace: .28, obs: 3.6, cue: 1.5, assist: false, need: 8 },
  { name: 'Legenda', v: 10, acc: .07, len: 58, gap: 2.6, reach: .6, air: .74, grace: .2, obs: 1.9, cue: 1.15, assist: false, need: 11 }];
const CH = [
  { name: 'Hutan Pagi', pal: PAL.pagi, song: 'pagi', items: ['rambutan', 'manggis', 'pisang'], obs: ['log', 'bush', 'mud', 'rock', 'branch', 'bush'], intro: 'Ayo kumpulkan buah untuk Pesta Bulan!', friend: 'oti', act: 'lambai', ask: 'Oti tersangkut! Lambaikan tangan!', thanks: 'Terima kasih! Oti ikut ke pesta!' },
  { name: 'Sungai Senja', pal: PAL.senja, song: 'senja', water: true, items: ['teratai', 'belimbing'], obs: ['log', 'bush', 'croc', 'rock', 'branch'], intro: 'Naik rakit! Awas ada buaya tidur.', friend: 'gempi', act: 'lompat', ask: 'Gempi terjebak lumpur! Lompat-lompat!', thanks: 'Hore! Gempi bebas dan ikut ke pesta!' },
  { name: 'Hutan Malam', pal: PAL.malam, song: 'malam', items: ['kunang'], obs: ['log', 'bush', 'rock', 'branch', 'mud'], intro: 'Tangkap kunang-kunang untuk lampu pesta!', friend: 'tata', act: 'menari', ask: 'Tata masih tidur. Menari, bangunkan dia!', thanks: 'Tata bangun! Ayo ke pesta!' },
  { name: 'Pesta Bulan', pal: PAL.malam, song: 'pesta', party: true, intro: 'Musik menyala: menari! Musik berhenti: jadi patung!' }];
const PIC = {
  lompat: '<g><circle cx="32" cy="12" r="7"/><path d="M32 22v17M32 26L18 14M32 26L46 14M32 39l-9 10M32 39l9 10"/></g><path d="M18 60h28"/>',
  jongkok: '<g><circle cx="30" cy="24" r="7"/><path d="M30 34l-4 12M30 37l16-2M26 46l14 1-4 11"/></g><path d="M10 6h44" stroke-dasharray="7 9"/>',
  lambai: '<circle cx="32" cy="15" r="7"/><path d="M32 24v20M32 44l-8 15M32 44l8 15"/><g class="a"><path d="M32 28L15 12M32 28L49 12"/></g>',
  menari: '<g><circle cx="32" cy="13" r="7"/><path d="M32 22v20M32 27l-16 6M32 27l15-11M32 42l-11 14M32 42l8 6-3 10"/></g>',
  pukul: '<circle cx="24" cy="14" r="7"/><path d="M24 23v19M24 42l-9 16M24 42l10 16M24 29l-10 6 5 7"/><g class="a"><path d="M24 28h24"/><circle cx="50" cy="28" r="5"/></g><path d="M58 18l3-4M60 28h4M58 38l3 4"/>',
  raih: '<circle cx="26" cy="22" r="7"/><path d="M26 31v16M26 47l-7 13M26 47l8 13M26 35l-11 8M26 35L40 18"/><circle cx="47" cy="9" r="6"/>',
  patung: '<circle cx="32" cy="13" r="7"/><path d="M32 22v20M32 27l-14 9M32 27l14 9M32 42l-6 17M32 42l6 17"/>',
  geser: '<circle cx="32" cy="14" r="7"/><path d="M32 23v18M32 41l-7 17M32 41l7 17M18 32H5l6-6M5 32l6 6M46 32h13l-6-6M59 32l-6 6"/>'
};

// ---- Keadaan ----
let W = 1280, H = 720, K = 1, HOR = 270, F = 767, CAMH = 2.2; const PZ = 5, ZF = 46;
let mode = 'free', scene = 'home', paused = false, T = 0, ch = CH[0], A = null, back = null, frame = null, objs = [], parts = [];
let ci = 0, list = [0, 1, 2, 3], phase = '', pt = 0, dist = 0, speed = 5, nextSide = 0, nextRow = 0, obT = 0, bendT = 0, bend = 0;
let score = 0, combo = 0, best = 0, got = 0, made = 0, fill = 0, magnet = 0, energyBar = 0, friends = [], party = null, stat = { clear: 0, statue: 0 }, camX = 0;
let P = [], inp = [mkIn(), mkIn()];
function mkIn() { return { x: 0, j: 0, h: 0, d: 0, e: 0, m: 0, t: 0, a: null, l: null }; }
function mkP(i) { return { i: i, x: i ? .8 : 0, v: 0, y: 0, air: 0, lj: inp[i].j, lh: inp[i].h, th: -9, a: null, l: null, tilt: 0, tj: -9, td: -9, duck: 0, e: 0, stun: 0, up: 0, ph: i, dizzy: 0 }; }
const lv = () => LV[opt.lvl];

let quality = 1, slowT = 0;
function resize() {
  const w = innerWidth, h = innerHeight, asp = w / h, dpr = Math.min(devicePixelRatio || 1, 2), cap = 1600 * quality;
  W = Math.max(720 * asp, 980); H = W / asp; const px = Math.min(w * dpr, cap); cv.width = Math.round(px); cv.height = Math.round(px / asp); K = cv.width / W;
  HOR = H * .375; CAMH = (H - HOR) * .76 / (F / PZ); loadArt(ch);
}
const cache = {};
function loadArt(c) {
  const k = c.pal === PAL.pagi ? 'p' : c.pal === PAL.senja ? 's' : 'm', p = c.pal;
  if (!cache[k]) { const S = x => sprite(x, p.fog); cache[k] = { tree: [S(treeSprite(p, 5)), S(treeSprite(p, 23)), S(treeSprite(p, 9, 1))], mid: [S(palmSprite(p, 3)), S(bananaSprite(p))], low: [S(taroSprite(p)), S(fernSprite(p)), S(mushSprite(p, k === 'm')), S(flowerSprite(p)), S(fernSprite(p)), S(taroSprite(p))], reed: S(reedSprite(p)), lotus: S(lotusSprite()), log: S(logSprite(p, k === 's')), rock: S(rockSprite(p)), bush: S(bushSprite(p)), mud: S(mudSprite(p)), croc: S(crocSprite()), branch: S(branchSprite(p)) }; ['rambutan', 'manggis', 'pisang', 'belimbing', 'teratai', 'kunang', 'emas'].forEach(i => cache[k][i] = { w: 1.05, h: 1.05, v: [itemSprite(i)] }); }
  A = cache[k]; back = backdrop(p, Math.round(W), Math.round(H), HOR); frame = frameLeaves(p, Math.round(W), Math.round(H));
}

// ---- Proyeksi ----
const bz = z => { const q = Math.max(0, z - PZ) / ZF; return bend * q * q * 620; };
const sx = (X, z) => W / 2 + (X - camX) * F / z + bz(z), sy = (Y, z) => HOR + (CAMH - Y) * F / z;
const HALF = () => ch.water ? 3.1 : 2.75;

function ground(p) {
  const gr = g.createLinearGradient(0, HOR, 0, H); gr.addColorStop(0, p.ground[0]); gr.addColorStop(1, p.ground[1]); g.fillStyle = gr; g.fillRect(0, HOR, W, H - HOR);
  const zs = []; for (let z = CAMH * F / (H - HOR) * .97; z < 90; z *= 1.13) zs.push(z); const hw = HALF();
  const strip = (w, c) => { g.fillStyle = c; g.beginPath(); zs.forEach(z => g.lineTo(sx(-w, z), sy(0, z))); for (let i = zs.length - 1; i >= 0; i--) g.lineTo(sx(w, zs[i]), sy(0, zs[i])); g.closePath(); g.fill(); };
  strip(hw + .34, p.edge); const pg = g.createLinearGradient(0, HOR, 0, H); pg.addColorStop(0, p.path[0]); pg.addColorStop(1, p.path[1]); strip(hw, pg);
  // garis tanah atau riak air yang bergerak ke arah pemain
  g.fillStyle = p.path[2]; const L = ch.water ? 1.6 : 2.4;
  for (let i = 0; i < 18; i++) {
    const z = i * L + L - dist % L + 1.2, id = Math.floor(dist / L) + i; if (z > 40) break; g.globalAlpha = .55 * clamp(1.3 - z / 40, 0, 1);
    if (ch.water) { g.fillStyle = i % 2 ? '#fff' : p.path[0]; for (let k = 0; k < 3; k++) { const X = ((id * 7.3 + k * 2.1) % 5.4) - 2.7 + Math.sin(T * 1.5 + id) * .1; el(g, sx(X, z), sy(0, z), F / z * .42, F / z * .035); g.fill(); } }
    else { const X = ((id * 3.7) % 4) - 2; el(g, sx(X, z), sy(0, z), F / z * .55, F / z * .07); g.fill(); el(g, sx(((id * 5.9) % 4.4) - 2.2, z + 1), sy(0, z + 1), F / z * .2, F / z * .035); g.fill(); }
  } g.globalAlpha = 1;
}
function put(o) {
  const s = o.s, z = o.z, k = F / z / 100, a = clamp((ZF - z) / 6, 0, 1) * (z < 2.5 ? clamp((z - 1.5), 0, 1) : 1); if (a <= 0) return;
  const f = z / ZF, im = s.v[s.v.length > 1 ? (f > .72 ? 3 : f > .5 ? 2 : f > .3 ? 1 : 0) : 0], sc = (o.k || 1) * k, w = im.width * sc, h = im.height * sc, x = sx(o.x, z), y = sy(o.y || 0, z);
  if (x + w < -20 || x - w > W + 20) return; g.globalAlpha = a; if (o.flip) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(im, -w / 2, y - h, w, h); g.restore(); } else g.drawImage(im, x - w / 2, y - h, w, h); g.globalAlpha = 1;
}

// ---- Isi hutan ----
function side(z) {
  [-1, 1].forEach(d => {
    const hw = HALF(); objs.push({ t: 'deco', s: pick(A.low), x: d * (hw + .75 + Math.random() * .9), z: z + Math.random(), k: .55 + Math.random() * .4, flip: Math.random() < .5 });
    if (Math.random() < .75) objs.push({ t: 'deco', s: pick(A.low), x: d * (hw + 2 + Math.random() * 4), z: z + Math.random(), k: .8 + Math.random() * .5, flip: Math.random() < .5 });
    if (Math.random() < .5) objs.push({ t: 'deco', s: pick(A.mid), x: d * (hw + 2.1 + Math.random() * 3), z: z + Math.random(), k: .6 + Math.random() * .3 });
    if (Math.random() < .8) objs.push({ t: 'deco', s: pick(A.tree), x: d * (hw + 2.4 + Math.random() * 7), z: z + Math.random(), k: .8 + Math.random() * .35, flip: Math.random() < .5 });
    if (ch.water && Math.random() < .6) objs.push({ t: 'deco', s: Math.random() < .6 ? A.reed : A.lotus, x: d * (hw - .1 + Math.random() * .3), z: z, k: .55 });
  });
}
let hgT = 0, wave = 0, waveX = 0;
function row(z) {
  const L = lv(); obT -= L.gap / speed;
  if (obT <= 0 && phase === 'run' && pt > 3) {
    let pool = ch.obs.slice(); if (inp.slice(0, opt.np).some(p => p.m === 1)) pool = pool.filter(k => k !== 'branch'); if (opt.lvl === 0) pool = pool.filter(k => k !== 'branch' || Math.random() < .4);
    const k = pick(pool), o = { t: 'obs', kind: k, s: A[k], z: z, x: 0, k: 1, hit: [0, 0] }; obT = L.obs * (.8 + Math.random() * .5);
    if (k === 'log') o.k = HALF() * 2 / 6.3; if (k === 'bush') o.k = HALF() * 2.1 / 6.6; if (k === 'branch') { o.k = HALF() * 2.7 / 7.6; o.y = 1.12; } if (k === 'rock' || k === 'mud' || k === 'croc') { o.x = (opt.np > 1 ? pick([-1.35, 1.35]) : clamp(P[0].x + (Math.random() - .5), -1.6, 1.6)); o.k = k === 'rock' ? .62 : k === 'mud' ? .6 : .55; o.w = k === 'croc' ? .85 : .7; }
    objs.push(o); if (k === 'log') [-1, 0, 1].forEach(i => item(clamp(waveX, -1.4, 1.4), z + i * .9, 1.35 - Math.abs(i) * .35)); return;
  }
  if (phase !== 'run') return; wave += .42 + opt.lvl * .1; if (Math.random() < .05) wave += 1.5; waveX = Math.sin(wave) * 1.9;
  if (hang > 0) { hang--; item(hangX, z, 1.5, 1); if (opt.np > 1) item(-hangX, z, 1.5, 1); return; } if (Math.random() < .07 && pt > 2) { hang = 3; hangX = pick([-1.2, 1.2]) * (.7 + Math.random() * .4); }
  if (opt.np > 1) { item(-1.25 + Math.sin(wave) * .95, z, .35); item(1.25 + Math.sin(wave * 1.13 + 1) * .95, z, .35); } else { item(waveX, z, .35); if (Math.random() < .12) item(-waveX, z, .35); }
}
let gold = 14, hang = 0, hangX = 0;
function item(x, z, y, hg) { let k = pick(ch.items); if (--gold < 0) { k = 'emas'; gold = 34; } objs.push({ t: 'item', kind: k, s: A[k], x: x, z: z, y: y, k: .7, hg: hg }); made++; }
function burst(x, y, c, n, big) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (big ? 260 : 150) * (.4 + Math.random()); parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, l: .7 + Math.random() * .4, c: pick(c), r: 4 + Math.random() * 6 }); } if (parts.length > 260) parts.splice(0, parts.length - 260); }
function pop(x, y, t) { parts.push({ x: x, y: y, vx: 0, vy: -90, l: .9, txt: t, c: '#fff' }); }
const CONF = ['#ffb52e', '#e2413a', '#1f9fa3', '#7fd062', '#ff8fb6', '#fff'];

// ---- Teks dan isyarat ----
let cueT = 0, cueK = '';
function cue(k, txt, sec, o) { o = o || {}; const e = $('cue'); if (cueK !== k + txt) { e.innerHTML = (PIC[k] ? '<svg class="pic ' + k + '" viewBox="0 0 64 64">' + PIC[k] + '</svg>' : ''); const s = document.createElement('span'); s.textContent = txt; e.appendChild(s); cueK = k + txt; if (o.say !== false) Snd.say(o.say || txt); } e.className = (o.sm ? 'sm' : '') + (o.warn ? ' warn' : ''); e.hidden = false; cueT = sec; }
function uncue() { $('cue').hidden = true; cueK = ''; cueT = 0; }
let hudS = '', hudC = '';
function hud() { const s = String(score), c = combo >= 5 ? 'x' + mult() + '  ' + combo + ' beruntun' : ''; if (s !== hudS) $('sc').textContent = hudS = s; if (c !== hudC) $('combo').textContent = hudC = c; }
const mult = () => Math.min(5, 1 + (combo / 10 | 0));

// ---- Alur permainan ----
function start() {
  Snd.init(); score = combo = best = got = made = fill = 0; friends = []; stat = { clear: 0, statue: 0 }; list = opt.chap.split('').map(Number); ci = 0; paused = false; gold = 14; P = []; for (let i = 0; i < opt.np; i++) P.push(mkP(i));
  ['home', 'pair', 'prep', 'wait', 'end', 'paused'].forEach(i => show(i, false)); show('hud', true); show('pau', true); show('pip', mode === 'single'); $('trail').hidden = false; scene = 'play'; lastSeen = T; chapter();
  if (mode === 'free') hint(matchMedia('(pointer:coarse)').matches ? 'Geser jari untuk bergerak. Usap ke atas untuk lompat, ke bawah untuk jongkok, ketuk untuk memukul.' : 'Panah kiri dan kanan untuk bergerak, atas untuk lompat, bawah untuk jongkok, Enter untuk memukul.' + (opt.np > 1 ? ' Pemain 2: A, D, W, S, F.' : ''), 7);
}
function chapter() {
  ch = CH[list[ci]]; objs = []; parts = []; loadArt(ch); Snd.play(ch.song); dist = 0; speed = lv().v; obT = 2; camX = 0; bend = 0; uncue(); show('meter', false); energyBar = 0;
  if (ch.party) { friends = friends.length ? friends : ['oti', 'gempi', 'tata']; party = { round: 0, st: 'wait', t: 0, bad: [0, 0], lit: 0 }; $('trail').firstChild.style.width = '0%'; go('party'); cue('menari', ch.intro, 5, { sm: true }); return; }
  for (let z = 2; z < ZF; z += 2.1) side(z); nextSide = 0; nextRow = 0; go('intro'); cue('geser', ch.intro, 4.2, { sm: true, say: ch.name + '. ' + ch.intro });
}
function go(p) { phase = p; pt = 0; }
let hintT = 0; function hint(t, s) { $('hint').textContent = t; show('hint', true); hintT = s; }
function finish() {
  scene = 'end'; const r = made ? got / made : 1, st = opt.lvl === 0 ? (r > .4 ? 3 : r > .2 ? 2 : 1) : r > .72 ? 3 : r > .45 ? 2 : 1, key = 'best' + opt.lvl + opt.np + opt.chap, old = store.get(key, 0); if (score > old) store.set(key, score);
  $('etitle').textContent = st === 3 ? 'Luar biasa!' : st === 2 ? 'Hebat sekali!' : 'Petualangan selesai!'; $('stars').innerHTML = [0, 1, 2].map(i => '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.8l-6.3 3.4L7 14.1 1.8 9.2l7.1-.9z" fill="' + (i < st ? '#ffb52e' : '#dfe6d3') + '" stroke="' + (i < st ? '#c97a08' : '#b9c4ae') + '" stroke-width="1.4" stroke-linejoin="round"/></svg>').join(''); $('enum').textContent = score.toLocaleString('id-ID') + ' poin';
  $('etext').textContent = (made ? got + ' dari ' + made + ' terkumpul, ' + best + ' beruntun terbanyak. ' : '') + (score > old && old ? 'Rekor baru!' : old ? 'Rekor: ' + Math.max(old, score).toLocaleString('id-ID') + '.' : ''); show('ewave', mode !== 'free'); show('hud', false); show('pau', false); show('end', true); $('again').focus(); wavT = 0; endT = 0; Snd.fx('win'); Snd.say($('etitle').textContent); Snd.play('pagi');
}
let wavT = 0, endT = 0, lastSeen = 0, autoP = false;
function pause(v, txt) { if (scene !== 'play') return; paused = v; autoP = !!txt; $('ptext').textContent = txt || 'Minum dulu, tarik napas, lalu lanjutkan.'; show('paused', v); if (v) { $('resume').focus(); Snd.play(null); } else { lastSeen = T; Snd.play(ch.song); } pushTv(); }
function home() { if (room) { room.tutup(); room = null; } show('kform', false); scene = 'home'; paused = false; if (mode === 'single') Camera.stop(); ['hud', 'pair', 'prep', 'wait', 'end', 'paused', 'pau', 'pip'].forEach(i => show(i, false)); show('home', true); ch = CH[0]; loadArt(ch); bend = camX = 0; Snd.play('pagi'); setRole(''); mode = 'free'; pushTv(); }

// ---- Langkah tiap frame ----
function players(dt) {
  const L = lv();
  P.forEach((p, i) => {
    const q = inp[i]; if (mode === 'free' || q.key) { q.e = Math.max(0, q.e - dt * .9); }
    const tx = clamp(opt.np > 1 ? (i ? 1.2 : -1.2) + q.x * 1.45 : q.x * 2.25, -2.3, 2.3), ox = p.x; p.x += (tx - p.x) * (1 - Math.exp(-dt * 11)); p.v = (p.x - ox) / Math.max(dt, .001); p.e += (q.e - p.e) * (1 - Math.exp(-dt * 8));
    p.tilt += (q.t - p.tilt) * (1 - Math.exp(-dt * 12)); if (q.a) { if (!p.a) p.a = q.a.slice(); q.a.forEach((v, n) => p.a[n] += (v - p.a[n]) * (1 - Math.exp(-dt * 22))); } else p.a = null; if (q.l) { if (!p.l) p.l = q.l.slice(); q.l.forEach((v, n) => p.l[n] += (v - p.l[n]) * (1 - Math.exp(-dt * 20))); } else p.l = null;
    if (q.h !== p.lh) { p.lh = q.h; p.th = T; Snd.fx('hit'); }
    if (q.j !== p.lj) { p.lj = q.j; p.tj = T; if (p.air <= 0 && !paused) { p.air = L.air; Snd.fx('jump'); } } if (q.d) { if (T - p.td > .5) Snd.fx('duck'); p.td = T; } p.duck += ((T - p.td < .35 ? 1 : 0) - p.duck) * (1 - Math.exp(-dt * 16));
    if (p.air > 0) { p.air -= dt; const u = clamp(1 - p.air / L.air, 0, 1); p.y = 4 * u * (1 - u) * 1.35; } else p.y = 0; p.stun = Math.max(0, p.stun - dt); p.dizzy = Math.max(0, p.dizzy - dt); p.ph += dt * (4 + speed * 1.15) * (p.y > 0 ? .3 : 1); p.up += (((p.y > .1 || p.e > .75) ? 1 : 0) - p.up) * (1 - Math.exp(-dt * 10));
  });
}
// posisi tangan tokoh di dunia game; jangkauannya sedikit dilebihkan supaya meraih terasa enak
function hands(p) { if (!p.a) return []; return [0, 1].map(i => ({ x: p.x + (i ? .36 : -.36) + p.a[i * 4 + 2] * .85, y: p.y + .94 - p.a[i * 4 + 3] * .85 })); }
function smash(p, o) { o.dead = 1; stat.clear++; combo += 2; score += 40 * mult(); Snd.fx('smash'); const x = sx(clamp(p.x, -2, 2), Math.max(o.z, 3)), y = sy(.8, Math.max(o.z, 3)); burst(x, y, ch.pal.leaf.concat(ch.pal.flower), 46, 1); pop(x, y - 60, pick(['Buk!', 'Kuat!', 'Dahsyat!'])); }
function clearObs(p, o) { o.hit[p.i] = 3; stat.clear++; combo++; score += 25 * mult(); Snd.fx('good'); pop(sx(p.x, PZ), sy(1.9, PZ), pick(['Mantap!', 'Lihai!', 'Keren!', 'Hap!'])); }
function bump(p, o) { o.hit[p.i] = 3; combo = 0; p.dizzy = 1.3; p.stun = .5; Snd.fx('bump'); burst(sx(p.x, PZ), sy(.8, PZ), o.kind === 'mud' ? ['#8e5d3e', '#b98257'] : ch.water ? ['#fff', '#8fd8dc'] : ['#fff3b0', '#ffb52e'], 14); pop(sx(p.x, PZ), sy(1.9, PZ), 'Ups!'); }
function runStep(dt) {
  const L = lv(); if (phase === 'run') speed = L.v + L.acc * pt * 1; const slow = P.some(p => p.stun > 0) ? .5 : 1, v = phase === 'meet' ? 0 : phase === 'arrive' ? speed * clamp(1 - pt / 1.6, 0, 1) : speed * slow, dz = v * dt;
  dist += dz; bendT += dz * .035; bend += ((phase === 'meet' ? 0 : Math.sin(bendT) * .8) - bend) * (1 - Math.exp(-dt * 1.2)); nextSide -= dz; if (nextSide <= 0) { nextSide += 2.1; side(ZF); } nextRow -= dz; if (nextRow <= 0) { nextRow += L.gap; row(ZF * .85); } magnet = Math.max(0, magnet - dt); hgT = Math.max(0, hgT - dt);
  const mean = P.reduce((a, p) => a + p.x, 0) / P.length; camX += (mean * .28 - camX) * (1 - Math.exp(-dt * 5));
  objs.forEach(o => {
    o.z -= dz; if (o.t === 'item') {
      if (magnet > 0 && o.z < PZ + 5 && o.z > PZ - .5) { const n = P.reduce((a, p) => Math.abs(p.x - o.x) < Math.abs(a.x - o.x) ? p : a); o.x += (n.x - o.x) * (1 - Math.exp(-dt * 9)); }
      if (o.z < PZ + .35 && o.z > PZ - .8 && !o.dead) P.forEach(p => { if (!o.dead && (Math.abs(p.x - o.x) < L.reach && (o.hg ? p.y > .3 || L.assist : o.y < .6 || p.y > o.y - 1.25 || L.assist) || !o.dead && hands(p).some(h => Math.abs(h.x - o.x) < .5 && Math.abs(h.y - o.y - .35) < (o.hg ? .75 : .5) && (o.hand = 1)))) { o.dead = 1; got++; combo++; fill++; best = Math.max(best, combo); const X = sx(o.x, o.z), Y = sy(o.y + .4, o.z); if (o.kind === 'emas') { score += 100; magnet = 6; Snd.fx('gold'); Snd.say('Durian emas!'); burst(X, Y, ['#ffd34d', '#fff7c2'], 26, 1); pop(X, Y, '+100'); } else { score += (o.hand && o.hg ? 25 : 10) * mult(); if (o.hand && o.hg) pop(X, Y, 'Dapat!'); Snd.fx('pick', combo % 10); burst(X, Y, ch.items[0] === 'kunang' ? ['#fff27a', '#fffde0'] : ['#fff', '#ffd15c', '#ff8a7a'], 6); } } });
      if (o.hg && !hgT && o.z < PZ + speed * L.cue && o.z > PZ) { hgT = 5; if (cueT <= 0) cue('raih', 'Raih buahnya!', L.cue); }
      if (o.z < PZ - .9 && !o.dead && !o.miss) { o.miss = 1; if (opt.lvl === 2) combo = 0; }
    }
    if (o.t === 'obs') {
      const eta = (o.z - PZ) / Math.max(1, speed), J = o.kind === 'log', D = o.kind === 'branch', B = o.kind === 'bush';
      if (B) { const q = eta < 1.05 && P.find(p => T - p.th < .3); if (q) { smash(q, o); return; } } if (eta < L.cue && eta > 0 && !o.told) { o.told = 1; if (J) cue('lompat', 'Lompat!', L.cue); else if (D) cue('jongkok', 'Jongkok!', L.cue); else if (B) cue('pukul', 'Pukul semaknya!', L.cue); else if (opt.lvl < 2) cue('geser', 'Geser!', L.cue * .8); }
      if (B && eta <= .02 && o.pend === undefined) o.pend = T; if (B && o.pend !== undefined && T - o.pend > (L.assist ? .05 : L.grace)) { o.dead = 1; if (L.assist) { Snd.fx('smash'); burst(sx(P[0].x, PZ), sy(.8, PZ), ch.pal.leaf, 30); } else P.forEach(p => bump(p, o)); return; }
      if (!B && eta <= .06) P.forEach(p => { const h = o.hit[p.i]; if (h === 3) return; const ok = J ? p.y > .22 || T - p.tj < L.air * .9 : D ? T - p.td < .55 : Math.abs(p.x - o.x) > o.w || p.y > .5; if (ok && (J || D)) { clearObs(p, o); return; } if (ok) { if (eta < -.5 / speed) o.hit[p.i] = 3; return; } if (!h) { o.hit[p.i] = 1; p.pend = T; } const late = T - p.pend; if (!(J || D)) { if (L.assist) { o.hit[p.i] = 3; p.dizzy = .8; if (o.kind === 'mud') { burst(sx(p.x, PZ), sy(0, PZ), ['#8e5d3e', '#b98257'], 12); Snd.fx('duck'); } else { p.air = L.air * .8; Snd.fx('jump'); } } else bump(p, o); return; } if (L.assist && late > .02) { if (J) p.air = L.air * .9; else p.td = T + .3; o.hit[p.i] = 3; Snd.fx(J ? 'jump' : 'duck'); return; } if (late > L.grace) bump(p, o); });
    }
  });
  objs = objs.filter(o => o.z > 1.4 && !o.dead);
  if (phase === 'intro' && pt > 4) go('run'); if (phase === 'run') { $('trail').firstChild.style.width = clamp(pt / L.len * 100, 0, 100) + '%'; if (pt > L.len) { go('arrive'); objs = objs.filter(o => o.t === 'deco' || o.z < PZ + 8); } }
  if (phase === 'arrive' && pt > 1.7) { go('meet'); energyBar = 0; objs = objs.filter(o => o.t === 'deco'); cue(ch.act, ch.ask, 99, { sm: true }); show('meter', true); }
  if (phase === 'meet') { let e = 0; P.forEach(p => { e += clamp(p.e - .12, 0, .8); if (T - p.tj < .3) e += ch.act === 'lompat' ? 1.6 : .7; if (T - p.th < .2) e += .5; }); energyBar = clamp(energyBar + dt * (e * 1.6 / P.length / lv().need * 2.4 + (opt.lvl === 0 ? .025 : 0)), 0, 1); $('meter').firstChild.style.width = energyBar * 100 + '%'; if (energyBar >= 1) { friends.push(ch.friend); score += 200; go('cheer'); show('meter', false); cue('', ch.thanks, 4, { sm: true }); Snd.fx('win'); burst(W / 2, H * .5, CONF, 70, 1); } }
  if (phase === 'cheer') { if (Math.random() < dt * 5) burst(Math.random() * W, H * .25, CONF, 8); if (pt > 4.2) { ci++; if (ci < list.length) chapter(); else finish(); } }
}
function partyStep(dt) {
  const Q = party, R = opt.lvl === 0 ? 4 : 5; Q.t += dt; P.forEach(p => { camX = 0; });
  if (Q.st === 'wait') { if (pt > 5.2) { Q.st = 'dance'; Q.t = 0; cue('menari', 'Menari!', 2); Snd.play('pesta'); } return; }
  if (Q.st === 'dance') { const e = P.reduce((a, p) => a + clamp(p.e + (T - p.tj < .35 ? .5 : 0), 0, 1), 0) / P.length; Q.lit = clamp(Q.lit + dt * e / R / 5.5, 0, 1); score += Math.round(e * dt * 60 * (1 + opt.lvl * .3)); if (Q.dur === undefined) Q.dur = 6 + Math.random() * 3; $('trail').firstChild.style.width = Math.min(100, (Q.round + clamp(Q.t / Q.dur, 0, 1)) / R * 100) + '%'; if (Q.t > Q.dur) { Q.st = 'freeze'; Q.t = 0; Q.bad = [0, 0]; Q.dur = undefined; Snd.play(null); Snd.fx('stop'); cue('patung', 'Jadi patung!', 9, { warn: true }); } return; }
  if (Q.st === 'freeze') { const hold = opt.lvl === 0 ? 2.6 : 3 + opt.lvl * .6, gr = 1.3 - opt.lvl * .15; P.forEach((p, i) => { if (Q.t > gr && Q.t < gr + hold && p.e > [.5, .34, .24][opt.lvl]) { if (!Q.bad[i]) { Snd.fx('bump'); pop(W / 2 + (opt.np > 1 ? (i ? 1 : -1) * W * .13 : 0), H * .5, 'Goyang!'); } Q.bad[i] = 1; } });
    if (Q.t > gr + hold) { const ok = P.filter((p, i) => !Q.bad[i]).length; if (ok) { stat.statue += ok; score += 300 * ok; Snd.fx('win'); burst(W / 2, H * .45, CONF, 50, 1); } Q.round++; if (Q.round >= R) { Q.st = 'done'; Q.t = 0; Q.lit = 1; $('trail').firstChild.style.width = '100%'; cue('', 'Pesta Bulan paling seru! Terima kasih, sahabat rimba!', 5, { sm: true }); Snd.play('pesta'); } else { Q.st = 'dance'; Q.t = 0; cue('menari', ok ? 'Bagus! Menari lagi!' : 'Hihi, goyang! Menari lagi!', 2.4); Snd.play('pesta'); } } return; }
  if (Q.st === 'done') { if (Math.random() < dt * 6) burst(Math.random() * W, H * .3, CONF, 12); if (Q.t > 5.5) { ci++; if (ci < list.length) chapter(); else finish(); } }
}
function step(dt) {
  if (scene === 'end') { endT += dt; const e = Math.max(inp[0].e, opt.np > 1 ? inp[1].e : 0); wavT = clamp(wavT + (e > .45 ? dt : -dt * .7), 0, 9); if (mode !== 'free' && endT > 4 && wavT > 2.2) start(); return; }
  if (scene !== 'play' || paused) { if (paused && autoP && live() && inp.slice(0, opt.np).some(p => p.m)) pause(false); return; }
  pt += dt; players(dt); if (ch.party) partyStep(dt); else runStep(dt); hud(); if (cueT > 0) { cueT -= dt; if (cueT <= 0) uncue(); } if (hintT > 0) { hintT -= dt; if (hintT <= 0) show('hint', false); }
  if (mode !== 'free') { if (live() && inp.slice(0, opt.np).some(p => p.m)) lastSeen = T; if (T - lastSeen > 2.5 && hintT <= 0) hint('Ayo berdiri di depan kamera!', .5); if (T - lastSeen > 8) pause(true, live() ? 'Tidak ada yang terlihat. Kembali ke depan kamera untuk lanjut.' : 'Kamera HP terputus. Buka lagi halaman kamera di HP.'); }
}

// ---- Gambar tiap frame ----
const FR = { oti: 1.0, gempi: 1.45, tata: 1.0 };
function drawPlayer(p) {
  const k = F / PZ / 100, x = sx(p.x, PZ), y0 = sy(0, PZ), y = sy(p.y, PZ); if (ch.water) { g.save(); g.translate(x, y0 + Math.sin(T * 3 + p.i) * 4); g.scale(k, k); g.rotate(clamp(p.v * .012, -.12, .12)); raft(g); g.restore(); } else { g.fillStyle = 'rgba(20,40,30,.28)'; el(g, x, y0, 58 * k * (1 - p.y * .25), 13 * k * (1 - p.y * .25)); g.fill(); }
  if (ch === CH[2]) { const r = g.createRadialGradient(x, y - 110 * k, 20, x, y - 110 * k, 240 * k); r.addColorStop(0, 'rgba(255,240,150,.33)'); r.addColorStop(1, 'rgba(255,240,150,0)'); g.fillStyle = r; g.fillRect(x - 250 * k, y - 360 * k, 500 * k, 500 * k); }
  g.save(); g.translate(x, y - (ch.water ? 24 * k : 0)); g.scale(k, k); if (p.dizzy > 0) g.rotate(Math.sin(T * 26) * .1 * Math.min(1, p.dizzy)); const stand = phase === 'meet' || phase === 'cheer' || ch.water; (p.i ? lalaBack : timoBack)(g, { t: stand ? T * 5 * (p.e > .2 ? 1 : .0) : p.ph, up: Math.max(p.up, phase === 'cheer' ? 1 : 0), duck: p.duck, fill: Math.ceil(fill / 7), lean: clamp(p.v * .12 + p.tilt * 2.2, -1.6, 1.6), a: phase === 'cheer' && p.e < .15 ? null : p.a, l: stand ? p.l : null });
  if (T - p.th < .22) { const u = (T - p.th) / .22; g.strokeStyle = 'rgba(255,255,255,' + (1 - u) + ')'; g.lineWidth = 9 * (1 - u) + 2; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * (22 + u * 40), -205 + Math.sin(a) * (22 + u * 40)); g.lineTo(Math.cos(a) * (40 + u * 62), -205 + Math.sin(a) * (40 + u * 62)); g.stroke(); } }
  if (p.dizzy > 0) for (let i = 0; i < 3; i++) { const a = T * 6 + i * 2.1; star(g, Math.cos(a) * 44, -190 + Math.sin(a) * 12, 10, '#ffd34d'); } g.restore();
}
function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - 1.57, q = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
function meetScene() {
  const z = 8.2, k = F / z / 100, x = sx(ch.friend === 'oti' ? 1.5 : 1.75, z), y = sy(0, z), u = phase === 'cheer' ? clamp(pt / .7, 0, 1) : 0, q = energyBar, o = { t: T, e: phase === 'cheer' ? 1 : 0, sad: phase !== 'cheer', blink: T % 3.4 < .13 }; g.save(); g.translate(x, y); g.scale(k * 1.15, k * 1.15);
  if (ch.friend === 'oti') { const sh = Math.sin(T * 24) * q * 5 * (1 - u); g.fillStyle = ch.pal.trunk[0]; g.beginPath(); g.moveTo(84, 6); g.quadraticCurveTo(118, -60, 120, -420); g.lineTo(172, -420); g.quadraticCurveTo(172, -60, 206, 6); g.fill(); g.fillStyle = ch.pal.trunk[2]; g.fillRect(120, -420, 11, 380); limb(g, 140, -160 + sh, -110, -142 + sh, 24, ch.pal.trunk[0]); limb(g, 130, -166 + sh, -106, -149 + sh, 7, ch.pal.trunk[2]); for (let i = 0; i < 9; i++) leaf(g, -100 + i * 22, -146 + sh, 46, 17, i % 2 ? 1 : -1, ch.pal.leaf[1], ch.pal.leaf[2]); clump(g, 150, -440 + sh, 150, ch.pal, rng(4)); g.translate(sh - 20, -158 * (1 - u * u)); g.rotate(sh * .02); otiFront(g, o); }
  if (ch.friend === 'gempi') { g.fillStyle = '#e8bd7d'; el(g, 0, 8, 220, 44); g.fill(); g.fillStyle = '#6e4630'; el(g, 0, 6, 150, 30); g.fill(); g.save(); g.beginPath(); g.rect(-300, -400, 600, 404); g.clip(); g.translate(Math.sin(T * 20) * q * 4 * (1 - u), 78 * (1 - q * .45) * (1 - u)); gempiFront(g, o); g.restore(); if (u < 1) { g.fillStyle = '#8e5d3e'; el(g, 0, 10, 128, 21); g.fill(); g.fillStyle = '#b98257'; el(g, -46, 6, 40, 5); g.fill(); } }
  if (ch.friend === 'tata') { g.fillStyle = '#4f6fae'; el(g, 0, 2, 120, 26); g.fill(); g.save(); g.scale(1.5, 1.5); g.drawImage(A.rock.v[0], -90, -96, 180, 117); g.translate(0, -84 + (u ? -30 * Math.sin(u * 3.14) : 0)); tataFront(g, o); g.restore(); if (!u) { g.fillStyle = '#fff'; g.font = '900 34px Grandstander,sans-serif'; [0, 1, 2].forEach(i => { const a = (T * .5 + i * .33) % 1; g.globalAlpha = (1 - a) * (1 - q * .6); g.fillText('z', 70 + a * 60, -250 - a * 90); }); g.globalAlpha = 1; } }
  g.restore();
}
function partyScene() {
  const p = ch.pal, base = H * .8; g.fillStyle = '#23566b'; g.beginPath(); g.moveTo(0, HOR + 30); g.quadraticCurveTo(W / 2, HOR - 26, W, HOR + 30); g.lineTo(W, H); g.lineTo(0, H); g.fill(); g.fillStyle = '#2f7480'; el(g, W / 2, base + H * .02, W * .52, H * .24); g.fill(); g.fillStyle = '#5b8fa0'; el(g, W / 2, base, W * .4, H * .15); g.fill();
  [[.06, 1.05], [.94, 1.1], [.2, .8], [.82, .84]].forEach((q, i) => { const im = A.tree[i % 3].v[0], s = q[1] * H / 1050; g.drawImage(im, q[0] * W - im.width * s / 2, H * .74 - im.height * s, im.width * s, im.height * s); }); [[.13, .6], [.9, .6], [.03, .8], [.98, .82]].forEach((q, i) => { const im = A.low[i].v[0], s = H / 900; g.drawImage(im, q[0] * W - im.width * s / 2, (q[1] + .12) * H - im.height * s, im.width * s, im.height * s); });
  const lit = party.lit; g.strokeStyle = '#1b2150'; g.lineWidth = 4; const cols = ['#ffb52e', '#e2413a', '#1fb7a8', '#ff8fb6', '#7fd062'];
  [[0, .17, .5, .3], [.5, .3, 1, .17]].forEach((l, r) => { const X = t => (l[0] + (l[2] - l[0]) * t) * W, Y = t => (l[1] + (l[3] - l[1]) * t + Math.sin(t * 3.14) * .07) * H; g.beginPath(); for (let t = 0; t <= 1.01; t += .1) g.lineTo(X(t), Y(t)); g.stroke(); for (let i = 0; i < 7; i++) { const t = (i + .5) / 7, x = X(t), y = Y(t) + 26, n = r * 7 + i, on = lit * 14 > n - .2, s = H / 720; if (on) { const q = g.createRadialGradient(x, y, 4, x, y, 74 * s); q.addColorStop(0, 'rgba(255,236,150,.75)'); q.addColorStop(1, 'rgba(255,236,150,0)'); g.fillStyle = q; g.fillRect(x - 80 * s, y - 80 * s, 160 * s, 160 * s); } g.fillStyle = on ? cols[n % 5] : '#46508c'; el(g, x, y, 20 * s, 25 * s); g.fill(); g.fillStyle = on ? '#fff3c0' : '#5a64a0'; el(g, x - 5 * s, y - 4 * s, 8 * s, 14 * s); g.fill(); g.fillStyle = '#1b2150'; g.fillRect(x - 9 * s, y - 28 * s, 18 * s, 6 * s); } });
  const fz = party.st === 'freeze', dn = party.st === 'dance' || party.st === 'done', s = H / 720; const row = friends.slice(0, 3);
  row.forEach((f, i) => { const x = W / 2 + (opt.np > 1 ? [-.36, .36, 0] : [-.27, .27, 0])[i] * Math.min(W, H * 1.7), y = base - H * (i === 2 ? .15 : .09); g.fillStyle = 'rgba(10,20,50,.3)'; el(g, x, y, 60 * s, 12 * s); g.fill(); g.save(); g.translate(x, y); g.scale(s * 1.25, s * 1.25); FRONT[f](g, { t: fz ? 1.3 : T + i * .4, e: dn ? .85 : fz ? .8 : .1, blink: T % 3.7 < .13 }); g.restore(); });
  P.forEach((q, i) => { const x = W / 2 + (opt.np > 1 ? (i ? 1 : -1) * W * .13 : 0) + q.x * (opt.np > 1 ? W * .05 : W * .11), y = base + H * .1, bad = fz && party.bad[i]; g.fillStyle = 'rgba(10,20,50,.35)'; el(g, x, y, 76 * s, 15 * s); g.fill(); g.save(); g.translate(x, y - (q.y * 95 * s)); g.scale(s * 1.6, s * 1.6); if (bad) g.rotate(Math.sin(T * 22) * .08); (i ? lalaFront : timoFront)(g, { t: fz && !bad ? 1.3 : T, e: dn ? Math.max(.12, q.e) : fz ? .7 : .1, up: T - q.tj < .4 ? 1 : 0, a: q.a, l: q.l, tilt: q.tilt, blink: !fz && T % 4.1 < .13 }); g.restore(); if (fz && !bad && party.t > .5) { g.strokeStyle = 'rgba(190,240,255,.9)'; g.lineWidth = 5; el(g, x, y - 130 * s, 130 * s, 170 * s); g.stroke(); } });
}
function homeScene() {
  const s = H / 720, port = W / H < 1.2, by = port ? H * .4 : H * .8, k = port ? Math.min(1.25, H / 1100) : 1.5 * s; ground(ch.pal); rays(ch.pal); const im = (o, x, y, q, f) => { const a = o.v[0], w = a.width * q, h = a.height * q; g.save(); g.translate(x, y); if (f) g.scale(-1, 1); g.drawImage(a, -w / 2, -h, w, h); g.restore(); };
  for (let i = 0; i < 17; i++) im(A.low[[0, 1, 4, 5, 1][i % 5]], W * (i + .3) / 16, HOR + (22 + (i * 29 % 34)) * s, (.42 + (i % 3) * .1) * s, i % 2);
  im(A.tree[2], W * .8, by - H * .16, .62 * s); im(A.mid[0], W * .36, by - H * .13, .7 * s); im(A.tree[0], W * .96, by - H * .02, .95 * s); im(A.tree[1], W * .02, by - H * .02, .9 * s, 1); im(A.mid[1], W * .88, by, .8 * s); im(A.low[3], W * .3, by - H * .05, .8 * s); im(A.low[0], W * .72, by - H * .12, .7 * s);
  const cast = port ? [['gempi', .74, -.05, 1], ['oti', .2, -.02, .95], ['lala', .72, .06, 1.1], ['timo', .4, .08, 1.35]] : [['gempi', .82, -.05, .95], ['oti', .5, -.05, .85], ['tata', .925, .055, .85], ['lala', .715, .03, 1.02], ['timo', .575, .07, 1.3]];
  cast.forEach((c, i) => { const x = c[1] * W, y = by + c[2] * H; g.fillStyle = 'rgba(20,50,30,.25)'; el(g, x, y, 62 * k * c[3], 12 * k * c[3]); g.fill(); g.save(); g.translate(x, y); g.scale(k * c[3], k * c[3]); FRONT[c[0]](g, { t: T + i, e: .12, up: c[0] === 'timo' && T % 6 < 2.2 ? 1 : 0, blink: (T + i) % 3.8 < .13, look: Math.sin(T * .6 + i) }); g.restore(); });
  g.save(); g.translate(W * (port ? .82 : .74), H * (port ? .2 : .2)); g.scale(k * .75, k * .75); rangko(g, { t: T, blink: T % 5 < .12 }); g.restore(); im(A.low[1], W * .5, by + H * .16, 1 * s); im(A.low[4], W * .98, by + H * .17, 1.1 * s, 1);
}
let dust = []; for (let i = 0; i < 34; i++) dust.push([Math.random(), Math.random(), .4 + Math.random(), Math.random() * 6]);
function rays(p) {
  if (p !== PAL.malam) { g.fillStyle = p.ray; [[.5, .1, .24], [.62, .1, .5], [.74, .08, .8]].forEach((r, i) => { const o = Math.sin(T * .3 + i) * .02; g.beginPath(); g.moveTo(W * (r[0] + .03), 0); g.lineTo(W * (r[0] + .03 + r[1]), 0); g.lineTo(W * (r[2] - .1 + r[1] * 2 + o), H); g.lineTo(W * (r[2] - .2 + o), H); g.fill(); }); }
}
function draw() {
  g.setTransform(K, 0, 0, K, 0, 0); const p = ch.pal; g.drawImage(back, -200 - camX * 18 - bend * 90, 0, W + 400, H);
  if (scene === 'home' || !P.length) homeScene(); else if (ch.party) partyScene();
  else { ground(p); rays(p); let done = false; const meet = phase === 'meet' || phase === 'cheer' || (phase === 'arrive' && pt > .5); objs.sort((a, b) => b.z - a.z); let m = false; objs.forEach(o => { if (meet && !m && o.z < 8.2) { m = true; meetScene(); } if (!done && o.z < PZ - .15) { done = true; P.slice().sort((a, b) => a.i - b.i).forEach(drawPlayer); } if (meet && o.t === 'deco' && Math.abs(o.x) < 3.4 && o.z < 8 && o.z > PZ) { put(o); return; } if (o.t === 'item') { if (o.hg && o.z < 30) { g.strokeStyle = p.leaf[1]; g.lineWidth = F / o.z * .04; g.beginPath(); g.moveTo(sx(o.x, o.z), sy(o.y + .6, o.z)); g.lineTo(sx(o.x, o.z) + Math.sin(o.x * 9) * 8, sy(o.y + 6, o.z)); g.stroke(); } const y = o.y; o.y = y + Math.sin(T * 4 + o.z) * .08; put(o); o.y = y; } else put(o); }); if (meet && !m) meetScene(); if (!done) P.forEach(drawPlayer); }
  g.fillStyle = p.dust; dust.forEach(d => { const x = ((d[0] + Math.sin(T * .2 + d[3]) * .05 + 1) % 1) * W, y = ((d[1] - T * .012 * d[2] + 100) % 1) * H; g.globalAlpha = (.35 + .35 * Math.sin(T * 2 * d[2] + d[3])) * .9; g.beginPath(); g.arc(x, y, (p === PAL.malam ? 3.6 : 2.4) * d[2], 0, TAU); g.fill(); }); g.globalAlpha = 1;
  if (scene !== 'home') g.drawImage(frame, 0, 0, W, H);
  parts.forEach(q => { g.globalAlpha = clamp(q.l * 2, 0, 1); if (q.txt) { g.font = '900 ' + 40 * H / 720 + 'px Grandstander,sans-serif'; g.textAlign = 'center'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#12382c'; g.strokeText(q.txt, q.x, q.y); g.fillStyle = q.c; g.fillText(q.txt, q.x, q.y); } else dot(g, q.x, q.y, q.r * clamp(q.l * 1.6, .2, 1), q.c); }); g.globalAlpha = 1;
}
let last = 0;
function tick(ms) { const raw = (ms - last) / 1000 || .016, dt = Math.min(.05, raw); last = ms;
  // perangkat lambat: turunkan ketajaman supaya gerakan tetap lancar
  if (raw < .3) { if (raw > .034) slowT += raw; else slowT = Math.max(0, slowT - raw * .7); if (slowT > 1.6 && quality > .5) { quality -= .17; slowT = 0; const px = Math.min(innerWidth * Math.min(devicePixelRatio || 1, 2), 1600 * quality); cv.width = Math.round(px); cv.height = Math.round(px * H / W); K = cv.width / W; } } sim(dt); draw(); requestAnimationFrame(tick); }
function sim(dt) { T += dt; step(dt); if (!paused) { parts.forEach(q => { q.l -= dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!q.txt) q.vy += 420 * dt; }); parts = parts.filter(q => q.l > 0); } }

// ---- Papan tombol, remote TV, sentuhan ----
const held = {}; const vis = () => ['paused', 'end', 'wait', 'prep', 'pair', 'home'].find(i => !$(i).hidden);
addEventListener('keydown', e => {
  const k = e.key, s = vis(); if (s && /^Arrow/.test(k)) { const b = Array.from(document.querySelectorAll('#' + s + ' button')).filter(x => x.offsetParent); if (b.length) { const i = b.indexOf(document.activeElement); b[(i + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1) + b.length * 2) % b.length].focus(); e.preventDefault(); } return; }
  if (scene !== 'play') return; if (k === 'Escape' || k === 'p' || k === 'GoBack') { pause(!paused); return; } if (e.repeat || paused) return; held[k.toLowerCase()] = 1; const J = [['arrowup', ' '], ['w']], X = [['enter', 'x'], ['f']], D = [['arrowdown'], ['s']];
  [0, 1].forEach(i => { if (J[i].indexOf(k.toLowerCase()) >= 0) { inp[i].j++; inp[i].e = Math.min(1, inp[i].e + .5); } if (X[i].indexOf(k.toLowerCase()) >= 0) { inp[i].h++; inp[i].e = Math.min(1, inp[i].e + .4); } if (D[i].indexOf(k.toLowerCase()) >= 0) inp[i].d = 1; }); if (/^Arrow| /.test(k)) e.preventDefault(); });
addEventListener('keyup', e => { const k = e.key.toLowerCase(); delete held[k]; if (k === 'arrowdown') inp[0].d = 0; if (k === 's') inp[1].d = 0; });
setInterval(() => { [['arrowleft', 'arrowright'], ['a', 'd']].forEach((q, i) => { const v = (held[q[1]] || 0) - (held[q[0]] || 0); if (v) { inp[i].x = clamp(inp[i].x + v * .055, -1, 1); inp[i].e = Math.min(.8, inp[i].e + .03); } }); }, 16);
const tch = {};
cv.addEventListener('pointerdown', e => { if (scene !== 'play' || mode !== 'free') return; tch[e.pointerId] = { y: e.clientY, x: e.clientX, i: opt.np > 1 && e.clientX > innerWidth / 2 ? 1 : 0, t: T }; });
cv.addEventListener('pointermove', e => { const q = tch[e.pointerId]; if (!q) return; const I = inp[q.i], dx = e.clientX - q.x, dy = e.clientY - q.y; I.x = clamp(I.x + dx / innerWidth * 3.2, -1, 1); I.e = Math.min(1, I.e + Math.abs(dx) / innerWidth * 1.6 + Math.abs(dy) / innerHeight * .4); q.x = e.clientX; if (dy < -46 && !q.u) { I.j++; q.u = 1; q.y = e.clientY; } else if (dy > 46 && !q.dn) { I.d = 1; q.dn = 1; setTimeout(() => I.d = 0, 420); } });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { const q = tch[e.pointerId]; if (q && !q.u && !q.dn && T - q.t < .2 && n === 'pointerup') { inp[q.i].h++; inp[q.i].e = Math.min(1, inp[q.i].e + .4); } delete tch[e.pointerId]; }));

// ---- Kamera ----
const pip = document.createElement('video'); pip.id = 'pip'; pip.muted = true; pip.playsInline = true; pip.hidden = true; document.body.appendChild(pip);
let role = '', seenT = 0, room = null, tvPeer = null, camPeer = null, camAt = -9, cmdSeen = null, cmdN = 0;
function setRole(r) { role = r; try { r ? sessionStorage.setItem('rimba.role', r) : sessionStorage.removeItem('rimba.role'); } catch (e) { } }
const live = () => mode === 'single' ? Camera.on : mode === 'tv' ? performance.now() / 1000 - camAt < 2.5 : true;
const STEPS = { single: ['Tampilkan layar HP di TV lewat Cast atau Screen Mirroring.', 'Sandarkan HP tegak di bawah TV, posisi mendatar, kamera depan menghadap kamu.', 'Kosongkan lantai, mundur 2 langkah, dan pastikan badan serta tangan terlihat.'], cam: ['Sandarkan HP di bawah TV, kamera depan menghadap pemain.', 'Mundur 2 langkah sampai badan dan tangan terlihat.', 'Biarkan halaman ini tetap terbuka selama bermain.'] };
function prep(r) { setRole(r); scene = 'home'; show('home', false); show('pair', false); show('prep', true); $('ptitle').textContent = r === 'cam' ? 'HP ini jadi kamera' : 'Siapkan kamera'; $('psteps').innerHTML = STEPS[r].map(s => '<li>' + s + '</li>').join(''); $('camtxt').textContent = 'Gambar kamera hanya diproses di HP ini, tidak dikirim atau disimpan.'; $('msg').textContent = ''; $('msg').className = ''; show('bCam', true); show('bStart', false); $('bStart').textContent = 'Mulai sekarang'; seenT = 0; Camera.load(); $('bCam').focus(); }
$('bCam').onclick = async () => {
  Snd.init(); const m = $('msg'); m.className = ''; m.textContent = 'Menyalakan kamera… izinkan bila diminta.';
  try { await Camera.start($('vid')); Camera.tracker.setN(opt.np); $('camtxt').textContent = ''; show('bCam', false); show('bStart', true); m.textContent = Camera.pose || Camera.failed ? 'Mencari pemain…' : 'Memuat pengenal gerak…'; wake(); }
  catch (e) { m.className = 'bad'; m.textContent = e && e.name === 'NotFoundError' ? 'Kamera tidak ditemukan di perangkat ini.' : e && e.name === 'NotReadableError' ? 'Kamera sedang dipakai aplikasi lain. Tutup dulu, lalu coba lagi.' : 'Kamera belum diizinkan. Kalau halaman baru saja memuat ulang, tekan sekali lagi. Periksa izin kamera di setelan browser. Kamera hanya jalan bila alamatnya diawali https.'; }
};
async function wake() { try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) { } }
Camera.prog = f => { if (!Camera.on || $('prep').hidden || f >= 1) return; $('msg').textContent = 'Memuat pengenal gerak… ' + Math.round(f * 100) + '%'; };
Camera.cb = s => {
  if (role === 'cam') { sendCam(s); } else { s.forEach((q, i) => Object.assign(inp[i], q)); }
  if (!$('prep').hidden) overlay(s);
};
function overlay(s) {
  const o = $('ov'), v = $('vid'), b = o.getBoundingClientRect(); o.width = b.width; o.height = b.height; const c = o.getContext('2d'), a = v.videoWidth / v.videoHeight, w = Math.min(b.width, b.height * a), h = w / a, x0 = (b.width - w) / 2, y0 = (b.height - h) / 2; c.lineWidth = 5;
  if (opt.np > 1) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(x0 + w / 2, y0); c.lineTo(x0 + w / 2, y0 + h); c.stroke(); c.setLineDash([]); }
  let ok = 0; Camera.tracker.p.forEach((p, i) => { if (p.m !== 2 || !p.pts) return; ok++; const X = k => x0 + p.pts[k][0] * w, Y = k => y0 + p.pts[k][1] * h; c.strokeStyle = i ? '#1fd1c8' : '#ffb52e'; c.lineWidth = 7; c.lineCap = 'round'; [[1, 2], [1, 3], [3, 5], [2, 4], [4, 6], [1, 7], [2, 8], [7, 8], [7, 9], [9, 11], [8, 10], [10, 12]].forEach(q => { if (p.pts[q[0]][2] < .4 || p.pts[q[1]][2] < .4) return; c.beginPath(); c.moveTo(X(q[0]), Y(q[0])); c.lineTo(X(q[1]), Y(q[1])); c.stroke(); }); [5, 6].forEach(k => { if (p.pts[k][2] > .4) dot(c, X(k), Y(k), 12, '#fff'); }); });
  const m = $('msg'); m.className = ''; if (role === 'cam') { m.textContent = (tvPeer ? 'Tersambung ke layar besar. ' : room ? (netMsg || 'Menunggu layar besar dibuka…') + ' ' : 'Masukkan kode dari layar besar. ') + (ok >= opt.np ? 'Pemain terlihat!' : s.some(q => q.m) ? 'Gerakan terbaca.' : ''); $('bStart').textContent = tvPeer && tvPeer.play ? 'Jeda / lanjut' : 'Mulai main'; $('bStart').hidden = !tvPeer; return; }
  if (ok >= opt.np) { seenT = seenT || performance.now(); const left = 3 - (performance.now() - seenT) / 1000; m.textContent = left > 0 ? 'Terlihat! Mulai dalam ' + Math.ceil(left) + '…' : 'Ayo!'; if (left <= 0) launch(); } else { seenT = 0; m.textContent = s.some(q => q.m) ? 'Gerakan terbaca. Mundur sedikit supaya badan dan tangan terlihat.' : opt.np > 1 ? 'Berdiri berdampingan, masing-masing di sisinya.' : 'Mencari pemain…'; }
}
function launch() { if (scene === 'play') return; mode = 'single'; pip.srcObject = Camera.stream; pip.play().catch(() => { }); start(); }
$('bStart').onclick = () => { if (role === 'cam') { cmdN++; sendCam(null, true); } else { full(); launch(); } };
function full() { try { const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (f && !document.fullscreenElement) { const r = f.call(e); if (r && r.then) r.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); }).catch(() => { }); } } catch (e) { } }

// ---- TV dan HP terpisah: hanya angka gerakan yang lewat, bukan gambar ----
let lastSend = 0, lastS = null;
function sendCam(s, now) { if (s) lastS = s; if (!room || !lastS) return; const t = performance.now(); if (!now && t - lastSend < 33) return; lastSend = t; room.presence({ role: 'cam', p: lastS, cmd: cmdN, k: (lastSend | 0) }).catch(() => { }); }
function pushTv() { if (room && role === 'tv') room.presence({ role: 'tv', np: opt.np, play: scene === 'play' }).catch(() => { }); }
const num = (v, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : 0;
const lim = v => Array.isArray(v) && v.length === 8 ? v.map(q => num(q, -4, 4)) : null;
function onPeers(c) {
  const ps = c.peers.filter(p => !p.sameTab && p.kind === 'viewer' && p.presence), by = r => ps.filter(p => p.presence.role === r).sort((a, b) => (b.isMe - a.isMe) || b.updatedAt - a.updatedAt)[0];
  if (role === 'cam') { const t = by('tv'); tvPeer = t ? { play: !!t.presence.play } : null; const n = t && t.presence.np === 2 ? 2 : 1; if (t && n !== opt.np) { opt.np = n; Camera.tracker.setN(n); } if (t && !lastS) room.presence({ role: 'cam' }).catch(() => { }); }
  if (role === 'tv') { const m = by('cam'); camPeer = m || null; if (m) { const d = m.presence; if (m.k !== d.k) camAt = performance.now() / 1000; if (Array.isArray(d.p)) d.p.slice(0, 2).forEach((q, i) => { if (q && typeof q === 'object') { inp[i].x = num(q.x, -1, 1); inp[i].j = num(q.j, 0, 1e9); inp[i].h = num(q.h, 0, 1e9); inp[i].t = num(q.t, -1, 1); inp[i].a = lim(q.a); inp[i].l = lim(q.l); inp[i].d = q.d ? 1 : 0; inp[i].e = num(q.e, 0, 1); inp[i].m = num(q.m, 0, 2); } }); const n = num(d.cmd, 0, 1e9); if (cmdSeen === null) cmdSeen = n; else if (n !== cmdSeen) { const baru = n > cmdSeen; cmdSeen = n; if (baru) { if (scene === 'play') pause(!paused); else tvStart(); } } } waitText(); }
}
function waitText() { if ($('wait').hidden) return; const ok = !!camPeer; $('wtitle').textContent = ok ? 'Kamera HP tersambung!' : 'Menunggu kamera HP'; $('wmsg').textContent = ok ? (inp.slice(0, opt.np).some(p => p.m) ? 'Pemain terlihat. Siap berangkat!' : 'Berdiri di depan HP sampai terlihat.') : netMsg; show('wStart', ok); }
const NET = { siap: '', ok: '', cari: 'Menyambungkan ke layar besar…', kode: 'Layar besar belum ditemukan. Periksa kodenya, dan pastikan halaman di layar besar masih terbuka.', jaringan: 'Belum tersambung ke internet perantara. Mencoba lagi…' };
async function connect(fail, kode) {
  if (room) { room.tutup(); room = null; } camPeer = tvPeer = null; cmdSeen = null; netMsg = '';
  Sambung.onStatus = k => { netMsg = NET[k] || ''; if (role === 'tv') waitText(); else if (role === 'cam') { if (netMsg) { $('msg').className = k === 'cari' ? '' : 'bad'; $('msg').textContent = netMsg; } if (k === 'kode') show('kform', true); if (k === 'ok') show('kform', false); } };
  Sambung.onKode = k => { const url = location.href.split('#')[0]; $('kode').textContent = k; $('alamat').textContent = url.replace(/^https?:\/\//, '').replace(/\/(index\.html)?$/, ''); const q = qrcode(0, 'M'); q.addData(url + '#kamera-' + k); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); show('qr', true); };
  room = await Sambung.ruang(role, kode); if (!room) { fail(); return false; } room.onPeers(onPeers); return true;
}
let netMsg = '';
const NOROOM = 'Browser ini terlalu lama untuk sambungan antarperangkat. Pakai “Main dengan kamera ini”, lalu Cast layar HP ke TV.';
function tvStart() { mode = 'tv'; cmdSeen = cmdSeen || 0; start(); pushTv(); }
function asTv() { setRole('tv'); show('home', false); show('pair', false); show('wait', true); $('wmsg').textContent = 'Menyambungkan…'; waitText(); connect(() => { $('wmsg').textContent = NOROOM; }).then(ok => { if (ok) pushTv(); }); }
function asCam(kode) { prep('cam'); lastS = null; const go = k => { try { sessionStorage.setItem('rimba.kode', k); } catch (e) { } show('kform', false); $('msg').className = ''; $('msg').textContent = 'Menyambungkan ke layar besar…'; connect(() => { $('msg').className = 'bad'; $('msg').textContent = NOROOM; }, k).then(ok => { if (ok) room.presence({ role: 'cam' }); }); };
  if (/^\d{4}$/.test(kode || '')) go(kode); else { show('kform', true); $('kin').focus(); }
  $('kform').onsubmit = e => { e.preventDefault(); const k = $('kin').value.trim(); if (/^\d{4}$/.test(k)) go(k); else { $('msg').className = 'bad'; $('msg').textContent = 'Kodenya 4 angka.'; } }; }

// ---- Tombol ----
function seg(id, key, conv) { const b = Array.from($(id).children), paint = () => b.forEach(x => x.setAttribute('aria-pressed', String(conv(x.dataset.v) === opt[key]))); b.forEach(x => x.onclick = () => { opt[key] = conv(x.dataset.v); store.set(key, opt[key]); paint(); Snd.init(); Snd.fx('tick'); }); if (!b.some(x => conv(x.dataset.v) === opt[key])) opt[key] = conv(b[0].dataset.v); paint(); }
seg('lvl', 'lvl', Number); seg('np', 'np', Number); seg('chap', 'chap', String);
$('bSingle').onclick = () => { Snd.init(); Snd.play('pagi'); full(); prep('single'); }; $('bPair').onclick = () => { show('home', false); show('pair', true); $('asTv').focus(); }; $('bFree').onclick = () => { full(); mode = 'free'; inp = [mkIn(), mkIn()]; start(); };
$('asTv').onclick = () => { Snd.init(); full(); asTv(); }; $('asCam').onclick = () => asCam(''); $('wStart').onclick = () => { Snd.init(); tvStart(); };
document.querySelectorAll('.back').forEach(b => b.onclick = () => { Camera.stop(); home(); }); $('again').onclick = start; $('toHome').onclick = $('quit').onclick = home; $('resume').onclick = () => pause(false); $('pau').onclick = () => pause(!paused);
$('snd').onclick = () => { Snd.init(); Snd.set(!Snd.on); $('wav').setAttribute('visibility', Snd.on ? 'visible' : 'hidden'); };
addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'play' && !paused) pause(true); else if (!document.hidden && Camera.on) wake(); });
if (window.speechSynthesis) speechSynthesis.getVoices();
resize(); Snd.song = 'pagi'; if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { });
let r0 = ''; try { r0 = sessionStorage.getItem('rimba.role') || ''; } catch (e) { } let k0 = ''; const hk = /^#kamera(?:-(\d{4}))?$/.exec(location.hash); if (hk) { r0 = 'cam'; k0 = hk[1] || ''; } if (r0 === 'cam' && !k0) try { k0 = sessionStorage.getItem('rimba.kode') || ''; } catch (e) { } if (location.hash === '#tv') r0 = 'tv';
if (r0 === 'cam') asCam(k0); else if (r0 === 'tv') asTv(); else if (r0 === 'single') prep('single');
window.__rimba = { sim: sim, draw: draw, get inp() { return inp; }, opt: opt, get s() { return { scene: scene, phase: phase, score: score, combo: combo, got: got, made: made, ci: ci, paused: paused, bar: energyBar, party: party && party.st, x: P.map(p => p.x), obs: objs.filter(o => o.t === 'obs'), PZ: PZ, speed: speed, m: inp.map(i => i.m), it: objs.filter(o => o.t === 'item') }; }, start: start };
requestAnimationFrame(tick);
// Versi baru di server: muat ulang sendiri, tetapi jangan pernah memotong permainan atau kamera yang sedang menyala
let versi = null, versiBaru = false;
function cekVersi() { fetch('versi.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(o => { if (!o || !o.v) return; if (versi === null) versi = o.v; else if (o.v !== versi) versiBaru = true; }).catch(() => { }); }
cekVersi(); setInterval(cekVersi, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) cekVersi(); });
setInterval(() => { if (versiBaru && !Camera.on && !camPeer && !(document.activeElement && document.activeElement.id === 'kin') && (scene === 'home' || (scene === 'end' && endT > 30))) location.reload(); }, 2000);
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
}
