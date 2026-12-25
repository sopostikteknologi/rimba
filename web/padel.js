// Padel Kilat: aturan main, fisika bola, lawan, dan tampilan. Regu 0 = pemain (dekat kamera), regu 1 = lawan.
{
const $ = i => document.getElementById(i), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), acak = (a, b) => a + Math.random() * (b - a), pilih = a => a[Math.random() * a.length | 0], show = (i, v) => { v ? $(i).removeAttribute('hidden') : $(i).setAttribute('hidden', ''); };
const simpan = { get: (k, d) => { try { const v = localStorage.getItem('padel.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('padel.' + k, JSON.stringify(v)); } catch (e) { } } };
const opt = { lvl: simpan.get('lvl', 0), np: simpan.get('np', 1), fmt: simpan.get('fmt', 'cepat') }, inp = Kendali.inp;
// T = lama bola terbang sampai memantul, g = gravitasi, win = toleransi waktu ayun (detik), jangkau = jarak raket, bantu = tarikan ke arah bola
const LV = [
  { nama: 'Ceria', T: 1.75, g: 5.4, win: .55, jangkau: 1.9, bantu: .8, sebar: 1.1, salah: .13, lariL: 2.9, lob: .18, luput: 0, auto: true },
  { nama: 'Jagoan', T: 1.32, g: 7.6, win: .34, jangkau: 1.35, bantu: .42, sebar: 2.5, salah: .05, lariL: 4.1, lob: .22, luput: .3, auto: false },
  { nama: 'Legenda', T: .95, g: 9.8, win: .2, jangkau: 1, bantu: .1, sebar: 4.2, salah: .015, lariL: 5.7, lob: .22, luput: .55, auto: false }], lv = () => LV[opt.lvl];
const PIC = { ayun: '<circle cx="24" cy="13" r="7"/><path d="M24 22v20M24 42l-9 16M24 42l10 16M24 28l-11 9"/><g class="a"><path d="M24 28l15-4"/><ellipse cx="49" cy="20" rx="9" ry="7" fill="none"/></g>', geser: '<circle cx="32" cy="14" r="7"/><path d="M32 23v18M32 41l-7 17M32 41l7 17M18 32H5l6-6M5 32l6 6M46 32h13l-6-6M59 32l-6 6"/>', smash: '<circle cx="28" cy="20" r="7"/><path d="M28 29v17M28 46l-8 14M28 46l9 14M28 33l-11 7"/><g class="a"><path d="M28 33l12-13"/><ellipse cx="47" cy="10" rx="8" ry="7" fill="none"/></g>' };

// ---- Panggung ----
let gl; try { gl = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.querySelector('#home .tag').textContent = 'Browser ini tidak mendukung gambar 3D (WebGL), jadi Padel Kilat tidak bisa dimainkan di sini. Coba lewat Chrome di HP atau laptop.'; document.querySelectorAll('.go button').forEach(b => b.hidden = true); throw e; }
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = .92;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .1, 260), arena = Arena.bangun(scene, gl), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const O = [
  Arena.orang(scene, { hadap: 1, x: 2, z: 6.5, kulit: '#c68f66', baju: '#ff7a2f', baju2: '#ffffff', celana: '#1c2b4a', rambut: '#221813', raket: '#ffd21f', gaya: 'topi' }),
  Arena.orang(scene, { hadap: 1, x: -2.5, z: 3.4, kulit: '#e0ad83', baju: '#ff7a2f', baju2: '#ffffff', celana: '#ffffff', rambut: '#33231b', raket: '#28c3b5', gaya: 'kuncir' }),
  Arena.orang(scene, { hadap: -1, x: -2.4, z: -6.4, kulit: '#a9714a', baju: '#19a89a', baju2: '#d8f13c', celana: '#0f2f45', rambut: '#171210', raket: '#f45d7c', gaya: 'pita' }),
  Arena.orang(scene, { hadap: -1, x: 2.4, z: -6.4, kulit: '#e7bd98', baju: '#19a89a', baju2: '#d8f13c', celana: '#ffffff', rambut: '#5a3a26', raket: '#5a7dff', gaya: 'kuncir' })];
O.forEach((o, i) => { o.regu = i < 2 ? 0 : 1; o.i = i; });
const RB = .075, bolaM = new THREE.Mesh(new THREE.SphereGeometry(RB, 24, 18), Arena.mat('#e2ff3a', .6, { emissive: '#b7e000', emissiveIntensity: .55 })); bolaM.castShadow = true; scene.add(bolaM);
const jejak = new THREE.InstancedMesh(new THREE.SphereGeometry(RB, 10, 8), new THREE.MeshBasicMaterial({ color: '#f2ff9a', transparent: true, opacity: .33, depthWrite: false }), 16); jejak.frustumCulled = false; scene.add(jejak); const jj = [];
const cincin = (r1, r2, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 56), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.rotation.x = -Math.PI / 2; m.position.y = .012; m.renderOrder = 2; scene.add(m); return m; };
const target = cincin(.44, .56, '#d8f13c', .95), sempit = cincin(.94, 1, '#ffffff', .9), bayang = cincin(0, .13, '#06162c', .5), kaki = [cincin(.36, .43, '#ffb52e', .8), cincin(.36, .43, '#38e0d4', .8)];
const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.09, .14), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 160), cf = []; conf.frustumCulled = false; { const k = new THREE.Color(), w = ['#ff7a2f', '#d8f13c', '#28c3b5', '#f45d7c', '#ffffff', '#ffd21f']; for (let i = 0; i < 160; i++) { conf.setColorAt(i, k.set(w[i % 6])); cf.push({ l: 0 }); } } scene.add(conf);
const pesta = () => cf.forEach(q => { q.x = acak(-5, 5); q.y = acak(3.5, 7); q.z = acak(-3, 7); q.vx = acak(-1, 1); q.vy = acak(-.5, 1.5); q.r = acak(0, 6); q.w = acak(3, 9); q.l = acak(2.4, 4); });

let mutu = 1, lambat = 0, tajam = true;
function ukur() { const w = innerWidth, h = innerHeight; let r = Math.min(devicePixelRatio || 1, 2.5) * mutu; const px = w * h * r * r, maks = 3840 * 2160; if (px > maks) r *= Math.sqrt(maks / px); gl.setPixelRatio(r); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = cam.aspect > 1.2 ? 36.5 : 60; cam.updateProjectionMatrix(); }
addEventListener('resize', ukur); ukur();

// ---- Bola: langkah tetap 1/120 detik, jadi ramalan dan kejadian sebenarnya selalu sama ----
const DT = 1 / 120, NETH = .92, b = { p: v3(0, 1, 0), v: v3(0, 0, 0), pantul: 0, net: false, dari: 0, hidup: false };
function langkah(q, g, kejadian) {
  const z0 = q.p.z; q.v.y -= g * DT; q.p.addScaledVector(q.v, DT);
  if (z0 * q.p.z <= 0 && z0 !== 0 && q.p.y < NETH + RB && Math.abs(q.p.x) < 5) { q.p.z = z0 > 0 ? .06 : -.06; q.v.z *= -.1; q.v.x *= .3; q.v.y *= .4; if (kejadian) kejadian('net'); }
  if (q.p.y < RB && q.v.y < 0) { q.p.y = RB; q.v.y *= -.76; q.v.x *= .82; q.v.z *= .82; if (kejadian) kejadian('lantai'); }
  if (Math.abs(q.p.x) < 5.3 && Math.abs(q.p.z) > 10 - RB && q.p.y < 4 && q.v.z * q.p.z > 0) { q.p.z = Math.sign(q.p.z) * (10 - RB); q.v.z *= -.74; q.v.x *= .9; if (kejadian) kejadian('kaca'); }
  if (Math.abs(q.p.z) < 10.3 && Math.abs(q.p.x) > 5 - RB && q.p.y < (Math.abs(q.p.z) > 6 ? 4 : 3) && q.v.x * q.p.x > 0) { q.p.x = Math.sign(q.p.x) * (5 - RB); q.v.x *= -.72; q.v.z *= .92; if (kejadian) kejadian(Math.abs(q.p.z) > 6 ? 'kaca' : 'jala'); }
}
function arahkan(dari, tx, tz, T, bebas) { const g = lv().g; let vx, vy, vz; for (let i = 0; i < 40; i++) { vx = (tx - dari.x) / T; vz = (tz - dari.z) / T; vy = (RB - dari.y + .5 * g * T * T) / T; if (bebas || dari.z * tz > 0) break; const tn = -dari.z / vz; if (dari.y + vy * tn - .5 * g * tn * tn > NETH + .24) break; T *= 1.05; } return v3(vx, vy, vz); }
function ramal(regu, servis) { // semua titik yang mungkin dipukul regu penerima
  const q = { p: b.p.clone(), v: b.v.clone() }, s = regu ? -1 : 1, g = lv().g, h = []; let n = 0, kaca = 0, t = 0; const ev = k => { if (k === 'lantai') n++; if (k === 'kaca') kaca++; };
  while (t < 5 && n < 2) { langkah(q, g, ev); t += DT; if (q.p.z * s > .5 && Math.abs(q.p.z) < 9.75 && Math.abs(q.p.x) < 4.95 && (n === 1 || !servis)) h.push({ t: t, x: q.p.x, y: q.p.y, z: q.p.z, n: n, kaca: kaca, vy: q.v.y }); } return h;
}
function titik(p, h, laju, voli) { let best = null, bs = 1e9; h.forEach(s => { if (s.n === 0 ? !voli || s.y < voli[0] || s.y > voli[1] || Math.abs(s.z) > 7 : s.y < .32 || s.y > 1.5) return; const j = Math.max(0, Math.hypot(s.x - p.x, (s.z - p.z) * .9) - .8), kurang = Math.max(0, j / laju - s.t), sk = Math.abs(s.y - (s.n ? .95 : (voli[0] + voli[1]) / 2)) * .9 + s.t * .3 + kurang * 7 + (s.vy > 0 ? .12 : 0) + (Math.abs(s.z) > 9.2 ? .5 : 0); if (sk < bs) { bs = sk; best = Object.assign({ kurang: kurang }, s); } }); return best; }

// ---- Keadaan pertandingan ----
let scn = 'home', jeda = false, T = 0, fase = '', ft = 0, tb = 0, kontak = null, skor = [0, 0], game = [0, 0], servis = 0, putaran = 0, tie = false, reli = 0, reliMaks = 0, stat = null, sisa = 0, lat = 0, mode = 'free', serang = [false, false], guncang = 0, pelan = 1, dekat = null, cueT = 0, cueK = '', hintT = 0, terlihatT = 0, akhirT = 0, wavT = 0, autoJ = false, kecT = 0;
const orangnya = i => i === 0 || (i === 1 && opt.np > 1), pj = i => i === 1 && opt.np > 1 ? 1 : 0;
function cue(k, t, d, o) { o = o || {}; const e = $('cue'); if (cueK !== k + t) { e.innerHTML = PIC[k] ? '<svg class="pic pukul" viewBox="0 0 64 64">' + PIC[k] + '</svg>' : ''; const s = document.createElement('span'); s.textContent = t; e.appendChild(s); cueK = k + t; if (o.say) Snd.say(o.say === true ? t : o.say); } e.className = (o.sm ? 'sm' : '') + (o.warn ? ' warn' : ''); show('cue', true); cueT = d; }
function hint(t, d) { $('hint').textContent = t; show('hint', true); hintT = d; }
const NP = ['0', '15', '30', '40'], KATA = { 0: 'kosong', 15: 'lima belas', 30: 'tiga puluh', 40: 'empat puluh' };
const poinTeks = r => tie ? String(skor[r]) : NP[Math.min(3, skor[r])];
function papan() { const L = opt.fmt === 'latihan', aku = opt.np > 1 ? 'Kalian' : 'Kamu'; const S = (c, t) => '<span class="' + c + '">' + t + '</span>'; $('papan').innerHTML = L ? S('n', 'Pukulan') + S('g', reli) + S('p', stat.pukul) + S('n', 'Sisa waktu') + S('g', '') + S('p', Math.ceil(sisa)) : S('n' + (servis === 0 ? ' sv' : ''), aku) + S('g', game[0]) + S('p', poinTeks(0)) + S('n' + (servis === 1 ? ' sv' : ''), 'Lawan') + S('g', game[1]) + S('p', poinTeks(1)); }

function mulai(m) {
  mode = m; Snd.init(); ['home', 'end', 'paused'].forEach(i => show(i, false)); show('hud', true); $('kec').className = m === 'single' ? 'pip' : ''; scn = 'main'; jeda = false; skor = [0, 0]; game = [0, 0]; putaran = 0; tie = false; stat = { pukul: 0, bagus: 0, smash: 0, menang: 0, kalah: 0, kmj: 0 }; reliMaks = reli = 0; sisa = 90; servis = opt.fmt === 'latihan' ? 1 : 0; terlihatT = T; O.forEach((o, i) => { const q = inp[pj(i)]; o.ls = q.s; o.lh = q.h; o.lj = q.j; o.senang = 0; o.sisiAyun = 0; }); Snd.play('lapangan'); bersiap(); papan();
  if (m === 'free') hint(matchMedia('(pointer:coarse)').matches ? 'Geser jari untuk bergerak, ketuk untuk mengayun, usap ke atas untuk lob.' : 'Gerakkan mouse atau tombol panah untuk bergerak, klik atau spasi untuk mengayun, panah atas untuk lob.' + (opt.np > 1 ? ' Pemain 2: A, D, F.' : ''), 8);
}
let srvO = null, srvSisi = 1, terima = null;
function bersiap() { // posisi sebelum servis; sisi berganti tiap poin seperti aturan padel
  fase = 'siap'; ft = 0; kontak = null; b.hidup = false; pelan = 1; dekat = null; const tot = skor[0] + skor[1]; srvSisi = tot % 2 ? -1 : 1; if (opt.fmt === 'latihan') { servis = 1; srvSisi = pilih([-1, 1]); }
  if (servis === 0) { srvO = O[opt.np > 1 ? putaran % 2 : 0]; O[srvO.i ? 0 : 1].tz = 3.2; } else { srvO = O[2 + (putaran >> 1) % 2]; O[srvO.i === 2 ? 3 : 2].tz = -3.4; }
  serang = [servis === 0, servis === 1]; srvO.ayun = null;
}
function pukulBola(o, tx, tz, T0, jenis, bebas) { const dr = b.p.clone(); b.v.copy(arahkan(dr, tx, tz, T0, bebas)); b.pantul = 0; b.net = false; b.dari = o.regu; b.hidup = true; tb = 0; kontak = null; reli++; const k = b.v.length() * 3.6 * (9.8 / lv().g) ** .35; if (o.regu === 0 && orangnya(o.i)) { $('kec').textContent = Math.round(k) + ' km/jam'; kecT = 1.6; stat.kmj = Math.max(stat.kmj, k); } bunyi(jenis === 'smash' ? 'smash' : 'raket', k); if (jenis === 'smash') guncang = .35; fase = 'reli'; }
function pukulServis(o, kuat) { const s = o.regu ? -1 : 1; b.p.set(o.x + .55 * s, .95, o.z - .35 * s); o.ayun = { t: T, lama: .34, jenis: 'fh', x: b.p.x, y: b.p.y, z: b.p.z }; reli = 0; pukulBola(o, -srvSisi * s * acak(1.4, 3.6), -s * acak(4.2, 6), lv().T * (1.12 - .14 * kuat), 'servis'); atur(true); }

// Tentukan siapa yang mengejar bola dan di titik mana
function atur(srv) {
  const r = 1 - b.dari, h = ramal(r, srv), L = lv(); let o; if (!h.length) { kontak = null; return; }
  const mend = h.find(s => s.n === 1) || h[0]; if (r === 0) { if (opt.np > 1) o = mend.x < 0 ? O[0] : O[1]; else o = terima || O[0]; } else { const f = [O[2], O[3]].sort((a, c) => Math.abs(a.x - mend.x) - Math.abs(c.x - mend.x)); o = f[0]; }
  const orangIni = r === 0 && orangnya(o.i), tinggi = b.v.y / L.g > .95; const k = titik(orangIni ? { x: mend.x, z: 6.2 } : o, h, orangIni ? 7 : L.lariL * (r ? 1 : 1.25), orangIni ? (tinggi && !srv ? [1.95, 2.5] : null) : [.8, 2.3]); if (!k) { kontak = null; return; }
  kontak = { o: o, t: k.t, x: k.x, y: k.y, z: k.z, n: k.n, orang: orangIni, smash: k.y > 1.85, waktu: T + k.t, kaca: k.kaca };
  if (!orangIni) { const s = O.indexOf(o) > 1 ? -1 : 1, kiri = (k.x - o.x) * s < 0 && !kontak.smash; kontak.jenis = kontak.smash ? 'sm' : kiri ? 'bh' : 'fh'; o.tx = k.x - (kontak.jenis === 'fh' ? .62 : kontak.jenis === 'bh' ? -.6 : .15) * s; o.tz = k.z + .4 * s; const sulit = clamp(k.kurang * 2.2, 0, 1); kontak.luput = r === 1 && (k.kurang > .28 || Math.random() < sulit * .8); kontak.gagal = r === 1 && opt.fmt !== 'latihan' && !kontak.luput && Math.random() < L.salah + sulit * .3 + Math.min(.12, reli * .006) + (b.kuat || 0) * .13; if (!kontak.luput) o.ayun = { t: kontak.waktu, lama: Math.min(.36, k.t * .8), jenis: kontak.jenis, x: k.x, y: k.y, z: k.z }; }
}
function keNet(o, x) { pukulBola(o, x, 0, 1, 'raket', true); const t = .5, g = lv().g; b.v.set((x - b.p.x) / t, (acak(.35, .75) - b.p.y + .5 * g * t * t) / t, -b.p.z / t); }
function pukulAI(k) {
  const o = k.o, r = o.regu, s = r ? -1 : 1, L = lv(); b.p.set(k.x, k.y, k.z); b.kuat = 0;
  if (k.gagal) { if (Math.random() < .5) { keNet(o, k.x * .8); return; } else pukulBola(o, clamp(k.x + acak(-2, 2), -4, 4), -s * 11.6, .95, 'raket'); return; }
  let tx, tz, TT = L.T; if (r === 1) { terima = opt.np > 1 ? null : Math.random() < (opt.lvl === 0 ? .92 : .76) ? O[0] : O[1]; const lob = Math.random() < L.lob + (b.lemah ? .12 : 0);
    if (terima === O[0]) { const pusat = O[0].x; tx = clamp(pusat + acak(-L.sebar, L.sebar), -4.2, 4.2); } else if (terima) tx = O[1].x + acak(-.7, .7); else tx = (Math.random() < .5 ? -1 : 1) * acak(1, 3.7);
    tz = acak(3.6, opt.lvl === 0 ? 5.6 : 8.4); if (lob) { TT *= 1.55; tz = acak(5, 7.4); } else if (k.smash && opt.lvl) TT *= .8; serang[1] = !lob && Math.random() < .5; if (opt.lvl === 0 && terima === O[0]) TT *= 1.05; }
  else { const jauh = O[2].x + O[3].x; tx = clamp(-Math.sign(jauh || 1) * acak(1, 4), -4.1, 4.1); tz = -acak(5, 8.6); TT *= acak(.92, 1.1); }
  pukulBola(o, tx, tz, TT, k.smash ? 'smash' : 'raket'); atur(false);
}
function pukulOrang(k, S) { // S: mutu ayunan 0..1, arah, dan jenisnya
  const o = k.o, L = lv(), q = inp[pj(o.i)], miring = o.regu === 0 ? clamp(q.t * 3.2 + (mode === 'free' ? (o.arah || 0) : 0), -1, 1) : 0, smash = k.smash && !S.lob, lob = S.lob, kuat = clamp((S.sv - 3) / 7, 0, 1);
  b.p.y = Math.max(.35, b.p.y); if (S.q < .34 && Math.random() < L.luput && opt.fmt !== 'latihan') { stat.pukul++; b.kuat = 0; if (Math.random() < .6) keNet(o, b.p.x * .7); else pukulBola(o, clamp(b.p.x + acak(-1, 1), -4, 4), -11.6, .95, 'raket'); return; }
  const terbuka = O[2].x + O[3].x > 0 ? -1 : 1, sisiX = Math.abs(miring) > .3 ? miring * 4 : terbuka * acak(1.2, 1.4 + S.q * 2.7); const tx = clamp(sisiX + acak(-1, 1) * (1 - S.q), -4.3, 4.3), tz = -(lob ? acak(7, 8.6) : smash ? acak(4.5, 7) : acak(4.8, 6.2 + S.q * 2.4));
  const TT = lob ? L.T * 1.65 : smash ? L.T * (.7 - .12 * S.q) : L.T * (1.12 - .2 * S.q - .16 * kuat); b.kuat = smash ? 1 : S.q * .5 + kuat * .5; b.lemah = S.q < .3; serang[0] = smash || S.q > .6; stat.pukul++; if (S.q > .66) stat.bagus++; if (smash) stat.smash++; pukulBola(o, tx, tz, TT, smash ? 'smash' : 'raket');
  if (smash) { cue('', pilih(['SMASH!', 'Dahsyat!']), .9); arena.sorak(.5); } else if (S.q > .8) cue('', pilih(['Sempurna!', 'Mantap!', 'Cantik!']), .8); else if (S.q > .45) cue('', pilih(['Bagus!', 'Oke!']), .6); atur(false);
}
function poin(r, sebab) {
  if (fase !== 'reli') return; fase = 'poin'; ft = 0; kontak = null; reliMaks = Math.max(reliMaks, reli); if (r === 0) { stat.menang++; [O[0], O[1]].forEach(o => o.senang = 1.5); arena.sorak(1); bunyi('sorak'); if (Math.random() < .5 || reli > 8) pesta(); } else { stat.kalah++; [O[2], O[3]].forEach(o => o.senang = 1.2); bunyi('oh'); }
  if (opt.fmt === 'latihan') { cue('', r === 0 ? 'Poin!' : pilih(['Lagi!', 'Hampir!', 'Ayo lagi!']), 1.4); return; }
  skor[r]++; const target = tie ? 7 : 4, L = 1 - r; let g = false; if (tie ? skor[r] >= target && skor[r] - skor[L] >= 2 : skor[r] >= 4) g = true; // skor 40-40 memakai poin emas: satu poin penentu
  if (g) { game[r]++; skor = [0, 0]; putaran++; servis = 1 - servis; const N = opt.fmt === 'set' ? 6 : 3; const usai = opt.fmt === 'set' ? tie || game[r] >= 6 && game[r] - game[L] >= 2 : game[r] >= N; if (usai) { fase = 'usai'; pesta(); } else { tie = opt.fmt === 'set' && game[0] === 6 && game[1] === 6; cue('', r === 0 ? 'Game untuk ' + (opt.np > 1 ? 'kalian' : 'kamu') + '!' : 'Game untuk lawan', 2.2, { say: true }); if (tie) hint('6 sama. Tie-break sampai 7.', 4); } }
  else { const a = +poinTeks(0), c = +poinTeks(1), emas = !tie && skor[0] === 3 && skor[1] === 3; cue('', emas ? 'Poin emas!' : sebab + (tie ? '' : '  ' + a + '–' + c), 1.9, { say: emas ? 'Empat puluh sama. Poin emas!' : tie ? a + ' ' + c : KATA[a] + ', ' + KATA[c] }); }
  papan();
}
function selesai() {
  scn = 'selesai'; akhirT = wavT = 0; const L = opt.fmt === 'latihan', m = L || game[0] > game[1], n = L ? stat.pukul : stat.menang, st = L ? (stat.pukul >= [12, 22, 30][opt.lvl] ? 3 : stat.pukul >= [6, 12, 16][opt.lvl] ? 2 : 1) : m ? (game[1] === 0 ? 3 : 2) : 1, key = 'best' + opt.fmt + opt.lvl + opt.np, lama = simpan.get(key, 0), nilai = L ? stat.pukul : reliMaks; if (nilai > lama) simpan.set(key, nilai);
  $('etitle').textContent = L ? 'Latihan selesai!' : m ? 'Menang!' : 'Pertandingan seru!'; $('stars').innerHTML = [0, 1, 2].map(i => '<svg viewBox="0 0 24 24"><path d="M12 1.8l3.1 6.5 7.1.9-5.2 4.9 1.3 7.1L12 17.8l-6.3 3.4L7 14.1 1.8 9.2l7.1-.9z" fill="' + (i < st ? '#d8f13c' : '#dbe4ee') + '" stroke="' + (i < st ? '#8fa80f' : '#b5c3d3') + '" stroke-width="1.4" stroke-linejoin="round"/></svg>').join('');
  $('enum').textContent = L ? stat.pukul + ' pukulan' : game[0] + ' – ' + game[1]; $('etext').textContent = 'Reli terpanjang ' + reliMaks + ' pukulan, terkencang ' + Math.round(stat.kmj) + ' km/jam' + (stat.smash ? ', ' + stat.smash + ' smash' : '') + '.' + (lama && nilai > lama ? ' Rekor baru!' : ''); show('ewave', mode !== 'free'); show('hud', false); show('pau', false); show('pip', false); show('end', true); $('again').focus(); Snd.fx('win'); Snd.say($('etitle').textContent); if (m) O[0].senang = O[1].senang = 4; Snd.play('lapangan');
}
function setJeda(v, t) { if (scn !== 'main') return; jeda = v; autoJ = !!t; $('ptext').textContent = t || 'Minum dulu, tarik napas, lalu lanjutkan.'; show('paused', v); if (v) { $('resume').focus(); Snd.play(null); } else { terlihatT = T; Snd.play('lapangan'); } }
function rumah() { scn = 'home'; jeda = false; ['hud', 'end', 'paused', 'cue'].forEach(i => show(i, false)); b.hidup = false; kontak = null; fase = ''; mode = 'free'; O[0].tx = 2; O[1].tx = -2.4; Kendali.pulang(); }

// ---- Kejadian bola ----
function kejadian(k) {
  if (k === 'lantai') { bunyi('lantai'); if (fase !== 'reli') return; const r = b.p.z > 0 ? 0 : 1; if (b.pantul === 0) { if (r === b.dari) { poin(1 - b.dari, b.net ? 'Net' : 'Keluar'); return; } b.pantul = 1; } else poin(b.dari, b.dari === 0 ? pilih(['Poin!', 'Masuk!']) : 'Poin lawan'); }
  else if (k === 'net') { bunyi('net'); b.net = true; } else { bunyi(k); if (fase === 'reli' && b.pantul === 0) poin(1 - b.dari, 'Keluar'); }
}
let sisaT = 0;
function fisika(dt) { sisaT += dt; while (sisaT >= DT) { sisaT -= DT; if (b.hidup) { langkah(b, lv().g, kejadian); if (Math.abs(b.p.x) > 9 || Math.abs(b.p.z) > 14) { if (fase === 'reli') poin(b.pantul ? b.dari : 1 - b.dari, b.pantul ? 'Keluar lapangan!' : 'Keluar'); if (Math.abs(b.p.x) > 14 || Math.abs(b.p.z) > 24) b.hidup = false; } } } }

// ---- Pemain sungguhan: posisi dari badan, pukulan dari ayunan ----
function kendaliOrang(o, dt) {
  const q = inp[pj(o.i)], L = lv(); let mx = opt.np > 1 ? (o.i ? 2.35 : -2.35) + q.x * 2.2 : q.x * 4.3; const K = kontak && kontak.o === o ? kontak : null; o.pose = q.a || null; o.lean = q.t * .35; o.jongkok += ((q.d ? 1 : 0) - o.jongkok) * Math.min(1, dt * 12);
  if (q.j !== o.lj) { o.lj = q.j; if (o.y <= 0) o.vy = 3.6; }
  let berdiri = mx, tz = fase === 'siap' && servis === 0 && srvO === o ? 8.1 : serang[0] ? 5.2 : 6.6; if (fase === 'siap' && servis === 0 && srvO === o) berdiri = srvSisi * 2.2 + q.x * .9;
  if (K) { const sisi = mx <= K.x ? 1 : -1; K.jenis = K.smash ? 'sm' : sisi * (o.kidal ? -1 : 1) > 0 ? 'fh' : 'bh'; const ideal = K.x - (K.smash ? .15 : sisi * .62), d = ideal - mx; K.jarak = Math.abs(d); const tarik = Math.abs(d) < 3.4 ? L.bantu : L.bantu * .5; berdiri = mx + d * tarik; tz = K.z + (K.smash ? .3 : .42); }
  o.tx = clamp(berdiri, -4.6, 4.6); o.tz = clamp(tz, 1, 9.3);
  // ayunan
  let S = null; if (q.s !== o.ls) { o.ls = q.s; o.lh = q.h; S = { sv: q.sv || 5, lob: q.sy < -.86 && Math.abs(q.sx) < .5, ss: q.ss }; } else if (q.h !== o.lh) { o.lh = q.h; S = { sv: 5, lob: false, ss: q.ss }; }
  if (S && mode !== 'free') { o.sisiAyun = clamp(o.sisiAyun + (q.ss ? 1 : -1), -4, 4); if (o.sisiAyun === -4) o.kidal = true; if (o.sisiAyun === 4) o.kidal = false; }
  if (fase === 'siap' && servis === 0 && srvO === o && ft > .9) { if (S || L.auto && ft > 5 && q.e > .3) pukulServis(o, clamp(((S || { sv: 4 }).sv - 3) / 7, 0, 1)); return; }
  if (!K || K.beres) { if (S && !o.ayun) o.ayun = { t: T + .1, lama: .28, jenis: 'fh', x: o.x + .8, y: 1, z: o.z - .5 }; return; }
  const tunda = mode === 'free' ? 0 : mode === 'tv' ? .16 : .09, kini = T - K.waktu, d = kini - tunda; if (S && !K.S) { if (d < -L.win * 1.5) { if (K.t > .7) hint('Terlalu cepat, tunggu bolanya!', .9); o.ayun = { t: T + .08, lama: .25, jenis: K.jenis, x: K.x, y: K.y, z: K.z }; } else { S.q = clamp(1 - Math.abs(d) / (L.win * 1.35), .12, 1); K.S = S; o.ayun = { t: Math.max(T + .05, K.waktu), lama: Math.max(.16, Math.min(.32, -kini + .1)), jenis: K.jenis, x: K.x, y: K.y, z: K.z }; } }
  if (kini >= 0) {
    const dkt = Math.abs(o.x - (K.x - (K.smash ? .15 : (K.jenis === 'fh' ? 1 : -1) * (o.kidal ? -1 : 1) * .62))) < L.jangkau; if (!K.S && L.auto && kini > .12 && q.e > .14) K.S = { q: .3, sv: 4, lob: false };
    if (K.S && dkt) { K.beres = true; if (!o.ayun || o.ayun.t < T - .1) o.ayun = { t: T, lama: .2, jenis: K.jenis, x: b.p.x, y: b.p.y, z: b.p.z }; pukulOrang(K, K.S); } else if (kini > L.win) { K.beres = true; hint(dkt ? 'Ayunkan tangan saat lingkaran mengecil!' : 'Geser badan ke lingkaran kuning!', 1.8); }
  }
}
function gerakAI(o) { const r = o.regu, s = r ? -1 : 1; if (kontak && kontak.o === o && !kontak.beres) return; const lain = O[r ? (o.i === 2 ? 3 : 2) : (o.i ? 0 : 1)]; if (fase === 'siap') { if (srvO === o) { o.tx = srvSisi * s * 2.2; o.tz = s * 8.1; } else if (r === servis) { o.tx = -srvSisi * s * 2.3; o.tz = s * 3.2; } else { o.tx = (r ? (o.i === 2 ? -1 : 1) : (lain.x > 0 ? -1 : 1)) * 2.5; o.tz = s * 6.8; } return; }
  if (r === 0) { if (Math.abs(lain.x) > .5) o.sisi = lain.x > 0 ? -1 : 1; o.tx = (o.sisi || -1) * 2.6; o.tz = serang[0] ? 3.2 : 5.6; } else { const c = clamp(b.p.x * .22, -.9, .9); o.tx = (o.i === 2 ? -2.4 : 2.4) + c; o.tz = serang[1] ? -3.3 : -6.7; } }

function step(dt0) {
  T += dt0; if (cueT > 0 && (cueT -= dt0) <= 0) { show('cue', false); cueK = ''; } if (hintT > 0 && (hintT -= dt0) <= 0) show('hint', false); if (kecT > 0 && (kecT -= dt0) <= 0) $('kec').textContent = '';
  if (scn === 'selesai') { akhirT += dt0; const e = Math.max(inp[0].e, opt.np > 1 ? inp[1].e : 0); wavT = clamp(wavT + (e > .45 ? dt0 : -dt0 * .7), 0, 9); if (mode !== 'free' && akhirT > 4 && wavT > 2.2) { show('pau', true); show('pip', mode === 'single'); mulai(mode); } }
  if (jeda) { if (autoJ && Kendali.live() && Kendali.terlihat()) setJeda(false); T -= dt0; return; }
  // gerak lambat saat bola tepat di depan pemain yang belum mengayun: memberi waktu tambahan
  const K = kontak && kontak.orang && !kontak.beres ? kontak : null, kini = K ? T - K.waktu : -9, tuju = K && !K.S && kini > -.02 ? .28 : 1; pelan += (tuju - pelan) * Math.min(1, dt0 * 20); const dt = dt0;
  if (scn === 'main') {
    ft += dt; if (opt.fmt === 'latihan' && fase !== 'usai') { const l = Math.ceil(sisa); sisa = Math.max(0, sisa - dt); if (Math.ceil(sisa) !== l || papan.p !== stat.pukul + reli * 1e4) { papan.p = stat.pukul + reli * 1e4; papan(); } if (sisa <= 0) { reliMaks = Math.max(reliMaks, reli); fase = 'usai'; ft = 0; kontak = null; cue('', 'Waktu habis!', 2, { say: true }); } }
    if (fase === 'siap') { const s = srvO.regu ? -1 : 1; if (ft > .9 && servis === 0) { if (cueT <= .1) cue('ayun', 'Ayun untuk servis!', .4, { say: ft < 1.1 }); } b.p.set(srvO.x + .5 * s, .55 + Math.abs(Math.sin(ft * 5.2)) * .5, srvO.z - .38 * s); b.v.set(0, 0, 0); if (servis === 1 && ft > 1.7) { terima = opt.np > 1 ? null : O[0]; pukulServis(srvO, .3); } }
    if (fase === 'poin' && ft > 2.3) { if (opt.fmt !== 'latihan' || sisa > 0) bersiap(); } if (fase === 'usai' && ft > 2.6) selesai();
    if (kontak && !kontak.orang && !kontak.beres && fase === 'reli' && T >= kontak.waktu) { kontak.beres = true; if (!kontak.luput) pukulAI(kontak); }
    if (K && fase === 'reli') { const s = kini; if (s > (opt.lvl === 0 ? -.42 : -.3) && s < .1 && !K.S && K.cue !== 1) { K.cue = 1; if (opt.lvl < 2) cue(K.smash ? 'smash' : 'ayun', K.smash ? 'Smash!' : 'Ayun!', .5); } else if (K.t > 1 && !K.cue && K.jarak > 2.2 && opt.lvl === 0) { K.cue = 2; cue('geser', 'Geser!', .7); } }
    if (mode !== 'free') { if (Kendali.live() && Kendali.terlihat()) terlihatT = T; if (T - terlihatT > 2.5 && hintT <= 0) hint('Ayo berdiri di depan kamera!', .5); if (T - terlihatT > 8) setJeda(true, Kendali.live() ? 'Tidak ada yang terlihat. Kembali ke depan kamera untuk lanjut.' : 'Kamera HP terputus. Buka lagi halaman kamera di HP.'); }
  } else if (scn === 'home') { O.forEach((o, i) => { o.tx = [2.1, -2.3, -2.3, 2.3][i] + Math.sin(T * .5 + i * 2) * .5; o.tz = [6.2, 3.6, -5, -6][i]; }); b.p.set(0, -5, 0); }
  // bola melambat bersama gerak lambat; jadwal kontak tetap memakai waktu bola
  if (scn !== 'home') fisika(dt * pelan);
  O.forEach(o => { if (scn === 'main') { if (orangnya(o.i)) kendaliOrang(o, dt); else gerakAI(o); } if (!orangnya(o.i) || scn !== 'main') o.pose = null; const maks = orangnya(o.i) && o.regu === 0 ? 9 : lv().lariL * (o.regu ? 1 : 1.3), dx = o.tx - o.x, dz = o.tz - o.z, D = Math.hypot(dx, dz), mau = Math.min(maks, D * 7), a = Math.min(1, dt * 11); o.vx += ((D > .02 ? dx / D * mau : 0) - o.vx) * a; o.vz += ((D > .02 ? dz / D * mau : 0) - o.vz) * a; o.x += o.vx * dt; o.z += o.vz * dt; if (scn !== 'home') { o.lihatX = b.p.x; o.lihatZ = b.p.z; } else { o.lihatX = undefined; o.lihatZ = undefined; } o.update(dt, T); });
}
const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), S4 = v3(1, 1, 1), cp = v3(0, 5, 15), cl = v3(0, 0, 0), a1 = v3(0, 0, 0), a2 = v3(0, 0, 0); let kamT = 0;
function gambar(dt) {
  bolaM.position.copy(b.p); bolaM.visible = scn !== 'home' && b.p.y > -1; bayang.visible = bolaM.visible && b.p.y > .2; bayang.position.set(b.p.x, .012, b.p.z); bayang.scale.setScalar(1 + b.p.y * .25);
  jj.unshift(b.hidup && b.v.length() > 3 && !jeda ? b.p.clone() : null); jj.length = 16; for (let i = 0; i < 16; i++) { const q = jj[i]; jejak.setMatrixAt(i, q ? M4.compose(q, Q4.identity(), S4.setScalar(.92 * (1 - i / 16))) : M4.makeScale(0, 0, 0)); } jejak.instanceMatrix.needsUpdate = true;
  const K = kontak && kontak.orang && !kontak.beres && fase === 'reli' ? kontak : null; target.visible = sempit.visible = !!K; if (K) { const u = clamp((K.waktu - T) / Math.max(.6, K.t), 0, 1); target.position.set(K.x, .014, K.z); sempit.position.set(K.x, .016, K.z); sempit.scale.setScalar(.52 + u * 2.3); target.material.color.set(K.S ? '#7dff8a' : K.smash ? '#ff8a3d' : '#d8f13c'); target.scale.setScalar(1 + Math.sin(T * 12) * .05); }
  kaki.forEach((m, i) => { const o = O[i]; m.visible = scn === 'main' && orangnya(i); m.position.set(o.x, .013, o.z); });
  let ada = false; cf.forEach((q, i) => { if (q.l > 0) { ada = true; q.l -= dt; q.vy -= 3 * dt; q.vy = Math.max(q.vy, -1.3); q.x += (q.vx + Math.sin(T * 3 + q.r) * .5) * dt; q.y += q.vy * dt; q.r += q.w * dt; E4.set(q.r, q.r * .7, 0); M4.compose(a1.set(q.x, q.y, q.z), Q4.setFromEuler(E4), S4.setScalar(q.y > 0 ? 1 : 0)); } else M4.makeScale(0, 0, 0); conf.setMatrixAt(i, M4); }); conf.visible = ada; conf.instanceMatrix.needsUpdate = true;
  // kamera
  kamT += dt; const tegak = cam.aspect < 1.2; if (scn === 'home') { const w = kamT * .07; a1.set(Math.sin(w) * 3.4 + 2.2, 2.5 + Math.sin(w * .7) * .4, 12.4); a2.set(-1.6, 1.25, 0); } else if (scn === 'selesai') { a1.set(O[0].x + Math.sin(T * .3) * 1.6, 1.9, O[0].z - 4.6); a2.set(O[0].x, 1.2, O[0].z); } else { const fx = O[0].regu === 0 ? (opt.np > 1 ? (O[0].x + O[1].x) / 2 : O[0].x) : 0; a1.set(fx * .34, tegak ? 7.6 : 5.1, tegak ? 20 : 16.3); a2.set(fx * .2 + b.p.x * .06, tegak ? .2 : .2, tegak ? .5 : .1); }
  const l = 1 - Math.exp(-dt * (scn === 'main' ? 3.2 : 1.6)); cp.lerp(a1, l); cl.lerp(a2, l); cam.position.copy(cp); if (guncang > 0) { guncang -= dt; cam.position.x += Math.sin(T * 90) * guncang * .12; cam.position.y += Math.cos(T * 77) * guncang * .1; } cam.lookAt(cl); arena.gerak(T, dt); gl.render(scene, cam);
}
let lalu = 0; function tick(ms) { const raw = (ms - lalu) / 1000 || .016, dt = Math.min(.05, raw); lalu = ms; if (raw < .4 && !document.hidden) { lambat = raw > .03 ? lambat + raw : Math.max(0, lambat - raw * .6); if (lambat > 2) { lambat = 0; if (mutu > .5) { mutu -= .15; ukur(); } else if (tajam) { tajam = false; gl.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } } } if (!otomatis) { step(dt); gambar(dt); } requestAnimationFrame(tick); }
let otomatis = false;

// ---- Suara: semuanya dibuat dengan Web Audio ----
Snd.songs.lapangan = { bpm: 118, root: 57, sc: [0, 2, 4, 7, 9], mel: '..5.7.5.|..4.5.2.|..5.7.9.|..8.7...|..5.7.5.|..4.2.4.|..2.4.5.|..0.....', bas: [0, 0, 5, 7, 0, 5, 7, 0], drum: 1 };
let ramai = null; function bunyi(k, a) {
  if (!Snd.ctx || !Snd.on) return; const c = Snd.ctx, t = c.currentTime, turun = (m, f, d, v, ty) => { const o = Snd.note(m, t, d, v, ty); o.frequency.exponentialRampToValueAtTime(f, t + d); };
  if (k === 'raket') { turun(64, 150, .09, .34, 'triangle'); Snd.noise(t, .05, 1900, .5); } if (k === 'smash') { turun(60, 80, .16, .55, 'triangle'); Snd.noise(t, .09, 1400, .9); Snd.noise(t + .02, .25, 500, .3); } if (k === 'lantai') { turun(50, 90, .07, .17, 'sine'); Snd.noise(t, .03, 900, .16); } if (k === 'kaca') { Snd.note(86, t, .16, .1); Snd.note(93, t, .1, .06); Snd.noise(t, .06, 2600, .3); turun(55, 100, .08, .14); } if (k === 'jala') { for (let i = 0; i < 4; i++) Snd.noise(t + i * .03, .05, 4200, .22); } if (k === 'net') Snd.noise(t, .16, 700, .3);
  if (k === 'sorak' || k === 'oh') { const n = k === 'sorak'; for (let i = 0; i < 3; i++) Snd.noise(t + i * .07, n ? 1.7 : .8, n ? 1100 + i * 500 : 420 + i * 120, n ? .22 : .13); if (n) for (let i = 0; i < 16; i++) Snd.noise(t + .1 + Math.random() * 1.1, .03, 1700 + Math.random() * 1500, .16); }
}

// ---- Tombol, remote, sentuhan ----
const tekan = {}; const ayunKe = (i, sy) => { const q = inp[i]; q.s++; q.sv = 6; q.sx = 0; q.sy = sy || 0; q.e = .6; };
addEventListener('keydown', e => { if (scn !== 'main') return; const k = e.key.toLowerCase(); if (k === 'escape' || k === 'p' || k === 'goback') { setJeda(!jeda); return; } if (jeda || e.repeat) return; tekan[k] = 1; if (k === ' ' || k === 'enter') { ayunKe(0); e.preventDefault(); } if (k === 'arrowup') ayunKe(0, -1); if (k === 'f') ayunKe(1); if (/^arrow/.test(k)) e.preventDefault(); });
addEventListener('keyup', e => { delete tekan[e.key.toLowerCase()]; });
setInterval(() => { [['arrowleft', 'arrowright'], ['a', 'd']].forEach((q, i) => { const v = (tekan[q[1]] || 0) - (tekan[q[0]] || 0); if (v) inp[i].x = clamp(inp[i].x + v * .045, -1, 1); if (mode === 'free') { inp[i].e = Math.max(0, inp[i].e - .012); O[i].arah = v * .8; } }); }, 16);
const cv = $('c'), sen = {}; cv.addEventListener('pointermove', e => { if (scn !== 'main' || mode !== 'free') return; const u = e.clientX / innerWidth; if (e.pointerType === 'mouse') { if (!tekan.arrowleft && !tekan.arrowright) inp[0].x = clamp((u - .5) * 2.7, -1, 1); return; } const q = sen[e.pointerId]; if (!q) return; const I = inp[q.i]; I.x = clamp(I.x + (e.clientX - q.x) / innerWidth * 3.4, -1, 1); q.x = e.clientX; q.jauh += Math.abs(e.movementX || 0); if (e.clientY - q.y < -60 && !q.lob) { q.lob = 1; ayunKe(q.i, -1); } });
cv.addEventListener('pointerdown', e => { if (scn !== 'main' || mode !== 'free' || jeda) return; if (e.pointerType === 'mouse') { ayunKe(0); return; } sen[e.pointerId] = { x: e.clientX, y: e.clientY, t: T, jauh: 0, i: opt.np > 1 && e.clientX > innerWidth / 2 ? 1 : 0 }; });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { const q = sen[e.pointerId]; if (q && n === 'pointerup' && !q.lob && T - q.t < .25 && q.jauh < 24) ayunKe(q.i); delete sen[e.pointerId]; }));
function seg(id, key, conv) { const x = Array.from($(id).children), cat = () => x.forEach(q => q.setAttribute('aria-pressed', String(conv(q.dataset.v) === opt[key]))); x.forEach(q => q.onclick = () => { opt[key] = conv(q.dataset.v); simpan.set(key, opt[key]); cat(); Snd.init(); Snd.fx('tick'); }); if (!x.some(q => conv(q.dataset.v) === opt[key])) opt[key] = conv(x[0].dataset.v); cat(); }
seg('lvl', 'lvl', Number); seg('np', 'np', Number); seg('fmt', 'fmt', String);
Kendali.tombol('bSingle', 'bPair', 'bFree'); $('again').onclick = () => { show('pau', true); show('pip', mode === 'single'); mulai(mode); }; $('toHome').onclick = $('quit').onclick = rumah; $('resume').onclick = () => setJeda(false);
document.addEventListener('visibilitychange', () => { if (document.hidden && scn === 'main' && !jeda) setJeda(true); });
Kendali.siap({ id: 'padel', np: () => opt.np, setNp: n => { opt.np = n; }, di: () => scn === 'main' ? (jeda ? 'jeda' : 'main') : scn === 'selesai' ? 'selesai' : 'siap', mulai: mulai, jeda: () => setJeda(!jeda), rumah: rumah });
window.__padel = { step: step, gambar: gambar, set auto(v) { otomatis = v; }, inp: inp, opt: opt, O: O, b: b, cam: cam, get s() { return { scn: scn, fase: fase, T: T, kontak: kontak, skor: skor, game: game, stat: stat, reli: reli, reliMaks: reliMaks, servis: servis, sisa: sisa, tie: tie, jeda: jeda, mutu: mutu, srvO: srvO }; }, cp: cp, cl: cl };
requestAnimationFrame(tick);
}
