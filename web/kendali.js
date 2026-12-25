// Kendali bersama semua permainan: kamera, sambungan TV dan HP, layar persiapan, navigasi remote, dan pembaruan otomatis.
// Permainan cukup memanggil Kendali.siap({...}) lalu membaca Kendali.inp tiap frame.
const Kendali = (function () {
  const $ = i => document.getElementById(i), show = (i, v) => { const e = $(i); if (e) v ? e.removeAttribute('hidden') : e.setAttribute('hidden', ''); }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ses = { get: k => { try { return sessionStorage.getItem('rimba.' + k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { v ? sessionStorage.setItem('rimba.' + k, v) : sessionStorage.removeItem('rimba.' + k); } catch (e) { } } };
  const kosong = () => ({ x: 0, j: 0, h: 0, d: 0, e: 0, m: 0, t: 0, a: null, l: null, s: 0, sv: 0, sx: 0, sy: 0, ss: 1 });
  document.body.insertAdjacentHTML('beforeend', `
<div id="top"><button id="hp" hidden></button><button id="snd" aria-label="Suara"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path id="wav" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg></button><button id="pau" aria-label="Jeda" hidden><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button></div>
<section id="pair" class="scr" hidden><div class="card"><h2>Perangkat ini jadi apa?</h2>
  <div class="two"><div><h3>Layar besar</h3><p>TV pintar atau laptop yang tersambung ke TV. Permainan tampil di sini.</p><button class="big" id="asTv">Jadi layar</button></div><div><h3>Kamera</h3><p>HP yang menghadap pemain. Gerakanmu dikirim ke layar besar.</p><button class="big" id="asCam">Jadi kamera</button></div></div>
  <p>Mulai dari layar besar. Sambungkan sekali saja, berlaku untuk semua permainan.</p><div class="row"><button class="alt back">Kembali</button></div></div></section>
<section id="prep" class="scr" hidden><div class="card">
  <div id="cam"><video id="vid" playsinline muted></video><canvas id="ov"></canvas><p id="camtxt"></p></div>
  <div style="display:grid;gap:.8em"><h2 id="ptitle">Siapkan kamera</h2><ol id="psteps"></ol><form id="kform" hidden><label for="kin">Kode yang tampil di layar besar</label><input id="kin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"><button class="alt">Sambungkan</button></form><p id="msg" role="status"></p><div id="ctl"></div><div class="row"><button class="big" id="bCam">Nyalakan kamera</button><button class="big" id="bStart" hidden>Mulai sekarang</button><button class="alt back">Kembali</button></div></div></div></section>
<section id="wait" class="scr" hidden><div class="card"><h2 id="wtitle">Menunggu kamera HP</h2><div class="row" style="flex-wrap:nowrap"><div id="qr" hidden></div><ol id="wsteps" style="margin:0;padding-left:1.3em;font-weight:500;display:grid;gap:.4em"><li><b>Pindai kode ini</b> dengan kamera HP.</li><li>Atau buka <span id="alamat"></span> di HP, lalu ketik kode <b id="kode">····</b></li><li>Sandarkan HP di bawah TV, menghadap pemain.</li></ol></div><p id="wmsg" role="status"></p><div class="row"><button class="big" id="wStart" hidden>Mulai main</button><button class="alt back">Kembali</button></div></div></section>`);
  const pip = document.createElement('video'); pip.id = 'pip'; pip.muted = true; pip.playsInline = true; pip.hidden = true; document.body.appendChild(pip);

  const K = { mode: 'free', role: '', inp: [kosong(), kosong()], hp: false, kosong: kosong };
  let cfg = { np: () => 1, setNp: () => { }, di: () => 'menu', mulai: () => { }, jeda: () => { }, rumah: () => { }, perintah: () => { } }, room = null, camAt = -9, cmdSeen = null, cmdN = 0, cmdK = '', netMsg = '', seenT = 0, tv = null, lastSend = 0, lastS = null, dikirim = '';
  const detik = () => performance.now() / 1000, np = () => cfg.np();
  K.live = () => K.mode === 'single' ? Camera.on : K.mode === 'tv' ? detik() - camAt < 2.5 : true;
  K.terlihat = () => K.inp.slice(0, np()).some(p => p.m);
  const setRole = r => { K.role = r; ses.set('role', r); };

  // ---- Kamera di perangkat ini ----
  const STEPS = { single: ['Tampilkan layar HP di TV lewat Cast, kabel HDMI, atau main langsung di layar ini.', 'Sandarkan perangkat tegak, posisi mendatar, kamera depan menghadap kamu.', 'Kosongkan lantai, mundur 2 langkah, dan pastikan badan serta tangan terlihat.'], cam: ['Sandarkan HP di bawah TV, kamera depan menghadap pemain.', 'Mundur 2 langkah sampai badan dan tangan terlihat.', 'Biarkan halaman ini tetap terbuka selama bermain.'] };
  function prep(r) { setRole(r); ['home', 'pair', 'wait'].forEach(i => show(i, false)); show('prep', true); $('ptitle').textContent = r === 'cam' ? 'HP ini jadi kamera' : 'Siapkan kamera'; $('psteps').innerHTML = STEPS[r].map(s => '<li>' + s + '</li>').join(''); $('camtxt').textContent = 'Gambar kamera hanya diproses di perangkat ini, tidak dikirim atau disimpan.'; $('msg').textContent = ''; $('msg').className = ''; show('bCam', true); show('bStart', false); $('bStart').textContent = 'Mulai sekarang'; seenT = 0; Camera.load(); $('bCam').focus(); }
  $('bCam').onclick = async () => {
    Snd.init(); const m = $('msg'); m.className = ''; m.textContent = 'Menyalakan kamera… izinkan bila diminta.';
    try { await Camera.start($('vid')); Camera.tracker.setN(np()); $('camtxt').textContent = ''; show('bCam', false); show('bStart', K.role !== 'cam'); m.textContent = Camera.pose || Camera.failed ? 'Mencari pemain…' : 'Memuat pengenal gerak…'; wake(); }
    catch (e) { m.className = 'bad'; m.textContent = e && e.name === 'NotFoundError' ? 'Kamera tidak ditemukan di perangkat ini.' : e && e.name === 'NotReadableError' ? 'Kamera sedang dipakai aplikasi lain. Tutup dulu, lalu coba lagi.' : 'Kamera belum diizinkan. Periksa izin kamera di setelan browser. Kamera hanya jalan bila alamatnya diawali https.'; }
  };
  async function wake() { try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) { } }
  Camera.prog = f => { if (!Camera.on || $('prep').hidden || f >= 1) return; $('msg').textContent = 'Memuat pengenal gerak… ' + Math.round(f * 100) + '%'; };
  Camera.cb = s => { if (K.role === 'cam') sendCam(s); else s.forEach((q, i) => Object.assign(K.inp[i], q)); if (!$('prep').hidden) overlay(s); };
  const bulat = (c, x, y, r) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  function overlay(s) {
    const o = $('ov'), v = $('vid'), b = o.getBoundingClientRect(), n = np(); o.width = b.width; o.height = b.height; const c = o.getContext('2d'), a = v.videoWidth / v.videoHeight, w = Math.min(b.width, b.height * a), h = w / a, x0 = (b.width - w) / 2, y0 = (b.height - h) / 2;
    if (n > 1) { c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.7)'; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(x0 + w / 2, y0); c.lineTo(x0 + w / 2, y0 + h); c.stroke(); c.setLineDash([]); }
    let ok = 0; Camera.tracker.p.forEach((p, i) => { if (p.m !== 2 || !p.pts) return; ok++; const X = k => x0 + p.pts[k][0] * w, Y = k => y0 + p.pts[k][1] * h; c.strokeStyle = i ? '#1fd1c8' : '#ffb52e'; c.lineWidth = 7; c.lineCap = 'round'; [[1, 2], [1, 3], [3, 5], [2, 4], [4, 6], [1, 7], [2, 8], [7, 8], [7, 9], [9, 11], [8, 10], [10, 12]].forEach(q => { if (p.pts[q[0]][2] < .4 || p.pts[q[1]][2] < .4) return; c.beginPath(); c.moveTo(X(q[0]), Y(q[0])); c.lineTo(X(q[1]), Y(q[1])); c.stroke(); }); [5, 6].forEach(k => { if (p.pts[k][2] > .4) bulat(c, X(k), Y(k), 12); }); });
    const m = $('msg'); if (K.role === 'cam') { m.className = ''; m.textContent = (tv ? 'Tersambung ke layar besar. ' : room ? (netMsg || 'Menunggu layar besar dibuka…') + ' ' : 'Masukkan kode dari layar besar. ') + (ok >= n ? 'Pemain terlihat!' : s.some(q => q.m) ? 'Gerakan terbaca. Mundur sedikit.' : 'Berdiri di depan kamera.'); return; }
    m.className = ''; if (ok >= n) { seenT = seenT || performance.now(); const left = 3 - (performance.now() - seenT) / 1000; m.textContent = left > 0 ? 'Terlihat! Mulai dalam ' + Math.ceil(left) + '…' : 'Ayo!'; if (left <= 0) launch(); } else { seenT = 0; m.textContent = s.some(q => q.m) ? 'Gerakan terbaca. Mundur sedikit supaya badan dan tangan terlihat.' : n > 1 ? 'Berdiri berdampingan, masing-masing di sisinya.' : 'Mencari pemain…'; }
  }
  function mulai(m) { K.mode = m; ['home', 'pair', 'prep', 'wait'].forEach(i => show(i, false)); show('pip', m === 'single'); show('hp', false); show('pau', true); cfg.mulai(m); }
  function launch() { if (cfg.di() === 'main') return; pip.srcObject = Camera.stream; pip.play().catch(() => { }); mulai('single'); }
  $('bStart').onclick = () => { full(); launch(); };
  function full() { try { const e = document.documentElement, f = e.requestFullscreen || e.webkitRequestFullscreen; if (f && !document.fullscreenElement) { const r = f.call(e); if (r && r.then) r.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => { }); }).catch(() => { }); } } catch (e) { } }

  // ---- TV dan HP terpisah: hanya angka gerakan yang lewat, bukan gambar ----
  function sendCam(s, now) { if (s) lastS = s; if (!room) return; const t = performance.now(); if (!now && t - lastSend < 33) return; lastSend = t; room.presence({ role: 'cam', p: lastS || [], cmd: cmdN, ck: cmdK, k: lastSend | 0 }); }
  const kirimPerintah = k => { cmdN++; cmdK = k; sendCam(null, true); };
  setInterval(() => { if (!room || K.role !== 'tv') return; const o = { role: 'tv', np: np(), di: cfg.di(), g: cfg.id || '' }, j = JSON.stringify(o); if (j !== dikirim) { dikirim = j; room.presence(o); } }, 250);
  const num = (v, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : 0, lim = v => Array.isArray(v) && v.length === 8 ? v.map(q => num(q, -4, 4)) : null;
  function onPeers(c) {
    const ps = c.peers.filter(p => !p.sameTab && p.presence), cari = r => ps.find(p => p.presence.role === r);
    if (K.role === 'cam') { const t = cari('tv'); tv = t ? { di: String(t.presence.di || 'menu'), g: String(t.presence.g || '') } : null; if (t) { const n = t.presence.np === 2 ? 2 : 1; if (n !== np()) { cfg.setNp(n); Camera.tracker.setN(n); } } tombolHp(); return; }
    if (K.role !== 'tv') return; const m = cari('cam'); K.hp = !!m;
    if (m) {
      const d = m.presence; camAt = detik();
      if (Array.isArray(d.p)) d.p.slice(0, 2).forEach((q, i) => { if (!q || typeof q !== 'object') return; const I = K.inp[i]; I.x = num(q.x, -1, 1); I.j = num(q.j, 0, 1e9); I.h = num(q.h, 0, 1e9); I.t = num(q.t, -1, 1); I.a = lim(q.a); I.l = lim(q.l); I.d = q.d ? 1 : 0; I.e = num(q.e, 0, 1); I.m = num(q.m, 0, 2); I.s = num(q.s, 0, 1e9); I.sv = num(q.sv, 0, 30); I.sx = num(q.sx, -1, 1); I.sy = num(q.sy, -1, 1); I.ss = q.ss ? 1 : 0; });
      const n = num(d.cmd, 0, 1e9), k = String(d.ck || ''); if (cmdSeen === null) cmdSeen = n; else if (n !== cmdSeen) { const baru = n > cmdSeen; cmdSeen = n; if (baru) { const di = cfg.di(); if (k === 'ok') { if (di === 'main' || di === 'jeda') cfg.jeda(); else if (di !== 'menu') tvStart(); } else if (k === 'daftar') { if (di !== 'menu') location.href = './'; } else cfg.perintah(k); } }
    }
    waitText();
  }
  function tombolHp() { // tombol di HP mengikuti apa yang tampil di layar besar
    const daftar = window.PERMAINAN || [], di = tv && tv.di, isi = !tv ? [] : di === 'menu' ? daftar.map(g => ['buka:' + g.id, g.nama]) : [['ok', di === 'main' ? 'Jeda' : di === 'jeda' ? 'Lanjut' : di === 'selesai' ? 'Main lagi' : 'Mulai main'], ['daftar', 'Semua permainan']], kunci = JSON.stringify(isi); if ($('ctl').dataset.k === kunci) return; $('ctl').dataset.k = kunci; $('ctl').textContent = '';
    isi.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = i && di !== 'menu' ? 'alt' : 'big'; b.textContent = q[1]; b.onclick = () => kirimPerintah(q[0]); $('ctl').appendChild(b); });
  }
  function waitText() {
    const h = $('hp'); if (K.role === 'tv') { const main = cfg.di() === 'main' || cfg.di() === 'jeda'; show('hp', !main && $('wait').hidden); h.className = K.hp ? '' : 'cari'; h.textContent = K.hp ? 'HP tersambung' : 'Mencari HP…'; } else show('hp', false);
    if (utama) { utama[0].textContent = K.role === 'tv' ? 'Main dengan HP' : 'Main dengan kamera ini'; utama[1].textContent = K.role === 'tv' ? 'Lihat kode sambungan' : 'TV dan HP terpisah'; } if (cfg.sambung) cfg.sambung(K.role === 'tv' && K.hp); if ($('wait').hidden) return;
    $('wtitle').textContent = K.hp ? 'Kamera HP tersambung!' : 'Menunggu kamera HP'; $('wmsg').textContent = K.hp ? (K.terlihat() ? 'Pemain terlihat. Siap!' : 'Nyalakan kamera di HP, lalu berdiri di depannya.') : netMsg; show('wStart', K.hp); $('wStart').textContent = cfg.di() === 'menu' ? 'Pilih permainan' : 'Mulai main';
  }
  $('hp').onclick = () => { ['home'].forEach(i => show(i, false)); show('wait', true); waitText(); };
  const NET = { cari: 'Menyambungkan ke layar besar…', kode: 'Layar besar belum ditemukan. Periksa kodenya, dan pastikan halaman di layar besar masih terbuka.', jaringan: 'Belum tersambung ke internet perantara. Mencoba lagi…' };
  async function connect(kode) {
    if (room) { room.tutup(); room = null; } K.hp = false; tv = null; cmdSeen = null; netMsg = ''; dikirim = '';
    Sambung.onStatus = k => { netMsg = NET[k] || ''; if (K.role === 'tv') waitText(); else if (K.role === 'cam') { if (netMsg) { $('msg').className = k === 'cari' ? '' : 'bad'; $('msg').textContent = netMsg; } else if (k === 'ok') { $('msg').className = ''; $('msg').textContent = 'Tersambung ke layar besar.'; } if (k === 'kode') show('kform', true); if (k === 'ok') show('kform', false); } };
    Sambung.onKode = k => { const url = location.href.split('#')[0].replace(/[^\/]*$/, '') + 'kamera.html'; $('kode').textContent = k; $('alamat').textContent = url.replace(/^https?:\/\//, ''); ses.set('kodeTv', k); const q = qrcode(0, 'M'); q.addData(url + '#' + k); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); show('qr', true); };
    room = await Sambung.ruang(K.role, K.role === 'tv' ? ses.get('kodeTv') : kode); if (!room) return false; room.onPeers(onPeers); return true;
  }
  const NOROOM = 'Browser ini terlalu lama untuk sambungan antarperangkat. Pakai “Main dengan kamera ini”, lalu Cast layar HP ke TV.';
  function tvStart() { K.mode = 'tv'; mulai('tv'); }
  K.jadiTv = tampil => { setRole('tv'); if (tampil) { show('home', false); show('pair', false); show('wait', true); $('wmsg').textContent = 'Menyambungkan…'; } waitText(); if (!room) connect().then(ok => { if (!ok) { $('wmsg').textContent = NOROOM; } }); };
  K.jadiKamera = kode => {
    prep('cam'); lastS = null; const go = k => { ses.set('kode', k); show('kform', false); $('msg').className = ''; $('msg').textContent = 'Menyambungkan ke layar besar…'; connect(k).then(ok => { if (!ok) { $('msg').className = 'bad'; $('msg').textContent = NOROOM; } else room.presence({ role: 'cam', p: [], cmd: cmdN }); }); };
    if (/^\d{4}$/.test(kode || '')) go(kode); else { show('kform', true); $('kin').focus(); }
    $('kform').onsubmit = e => { e.preventDefault(); const k = $('kin').value.trim(); if (/^\d{4}$/.test(k)) go(k); else { $('msg').className = 'bad'; $('msg').textContent = 'Kodenya 4 angka.'; } };
  };

  // ---- Tombol bersama ----
  let utama = null; const pulang = () => { ['pair', 'prep', 'wait', 'pip', 'pau'].forEach(i => show(i, false)); if (K.role !== 'tv') { Camera.stop(); setRole(''); } K.mode = 'free'; show('home', true); waitText(); };
  K.pulang = pulang; // dipanggil permainan saat kembali ke menunya
  document.querySelectorAll('.back').forEach(b => b.onclick = () => { if (K.role === 'cam') { Camera.stop(); setRole(''); if (room) { room.tutup(); room = null; } location.href = './'; return; } pulang(); cfg.rumah(); });
  $('asTv').onclick = () => { Snd.init(); full(); K.jadiTv(true); }; $('asCam').onclick = () => { location.href = 'kamera.html'; }; $('wStart').onclick = () => { Snd.init(); if (cfg.di() === 'menu') { show('wait', false); show('home', true); waitText(); const b = document.querySelector('#home a,#home button'); if (b) b.focus(); } else tvStart(); };
  $('pau').onclick = () => cfg.jeda(); $('snd').onclick = () => { Snd.init(); Snd.set(!Snd.on); $('wav').setAttribute('visibility', Snd.on ? 'visible' : 'hidden'); };
  // Tiga tombol di menu tiap permainan
  K.tombol = (single, pair, free) => { utama = [$(single), $(pair)];  $(single).onclick = () => { Snd.init(); full(); if (K.role === 'tv') { tvStart(); return; } prep('single'); }; $(pair).onclick = () => { if (K.role === 'tv') { show('home', false); show('wait', true); waitText(); return; } show('home', false); show('pair', true); $('asTv').focus(); }; $(free).onclick = () => { Snd.init(); full(); K.inp.forEach(i => Object.assign(i, kosong())); mulai('free'); }; };
  const layar = () => Array.from(document.querySelectorAll('.scr')).filter(e => !e.hidden).pop();
  addEventListener('keydown', e => { // tombol panah remote TV berpindah antar tombol
    const s = layar(); if (!s || !/^Arrow/.test(e.key) || /INPUT/.test((document.activeElement || {}).tagName)) return; const b = Array.from(s.querySelectorAll('button,a[href]')).concat(Array.from(document.querySelectorAll('#top button'))).filter(x => x.offsetParent || x.closest('#top') && !x.hidden); if (!b.length) return; e.preventDefault(); e.stopImmediatePropagation();
    const kini = document.activeElement; if (b.indexOf(kini) < 0) { b[0].focus(); return; } const r = kini.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; let pilih = null, skor = 1e9;
    b.forEach(x => { if (x === kini) return; const q = x.getBoundingClientRect(), dx = clamp(cx, q.left, q.right) - cx || q.left + q.width / 2 - cx, dy = clamp(cy, q.top, q.bottom) - cy || q.top + q.height / 2 - cy, maju = D[0] ? (q.left + q.width / 2 - cx) * D[0] : (q.top + q.height / 2 - cy) * D[1], samping = Math.abs(D[0] ? clamp(cy, q.top, q.bottom) - cy : clamp(cx, q.left, q.right) - cx); if (maju < 6) return; const n = maju + samping * 2.5; if (n < skor) { skor = n; pilih = x; } }); if (pilih) pilih.focus();
  }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Camera.on) wake(); });

  K.siap = c => { cfg = Object.assign(cfg, c); const r = ses.get('role'); if (r === 'tv' || location.hash === '#tv') K.jadiTv(false); };
  // ---- Versi baru di server: muat ulang sendiri, tetapi jangan pernah memotong permainan atau kamera ----
  let versi = null, baru = false; const cek = () => fetch('versi.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(o => { if (!o || !o.v) return; if (versi === null) versi = o.v; else if (o.v !== versi) baru = true; }).catch(() => { });
  cek(); setInterval(cek, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) cek(); });
  setInterval(() => { const d = cfg.di(); if (baru && !Camera.on && (d === 'menu' || d === 'siap') && !(document.activeElement && document.activeElement.id === 'kin')) location.reload(); }, 2000);
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
  if (window.speechSynthesis) speechSynthesis.getVoices();
  return K;
})();
