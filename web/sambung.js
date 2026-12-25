// Sambungan TV dan HP tanpa akun. Yang lewat hanya angka gerakan, bukan gambar kamera.
// Jalur utama: WebSocket biasa ke server perantara (MQTT), yang didukung hampir semua browser TV.
// Bila kedua perangkat mendukung WebRTC, sambungan otomatis pindah ke jalur langsung yang lebih cepat.
const RELAI_UMUM = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];

// Klien MQTT 3.1.1 mini: sambung, langganan satu topik, kirim QoS 0.
function Mqtt(url, topik, onPesan, onUbah) {
  const M = this, te = new TextEncoder(), td = new TextDecoder(); let ws = null, sisa = new Uint8Array(0), mati = false, jeda = 1000, ping = 0; M.siap = false; M.url = url;
  const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); };
  const paket = (jenis, isi) => { const p = []; let n = isi.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; p.push(d); } while (n); return new Uint8Array([jenis].concat(p, isi)); };
  const baca = () => {
    for (; ;) {
      if (sisa.length < 2) return; let i = 1, n = 0, k = 1, d; do { if (i >= sisa.length) return; d = sisa[i++]; n += (d & 127) * k; k *= 128; } while (d & 128); if (sisa.length < i + n) return;
      const jenis = sisa[0] >> 4, isi = sisa.subarray(i, i + n); sisa = sisa.slice(i + n);
      if (jenis === 2) { if (isi[1] !== 0) { ws.close(); return; } ws.send(paket(0x82, [0, 1].concat(str(topik), [0]))); }
      else if (jenis === 9) { M.siap = true; jeda = 1000; onUbah(); }
      else if (jenis === 3) { const t = (isi[0] << 8) + isi[1]; let o; try { o = JSON.parse(td.decode(isi.subarray(2 + t))); } catch (e) { continue; } if (o && typeof o === 'object') onPesan(o, M); }
    }
  };
  const buka = () => {
    if (mati) return; let w; try { w = new WebSocket(url, 'mqtt'); } catch (e) { return; } ws = w; w.binaryType = 'arraybuffer'; sisa = new Uint8Array(0); const batas = setTimeout(() => { if (!M.siap) w.close(); }, 9000);
    w.onopen = () => { w.send(paket(0x10, str('MQTT').concat([4, 2, 0, 60], str('rimba' + Math.random().toString(36).slice(2, 12))))); clearInterval(ping); ping = setInterval(() => { if (w.readyState === 1) w.send(new Uint8Array([0xC0, 0])); }, 25000); };
    w.onmessage = e => { const b = new Uint8Array(e.data), g = new Uint8Array(sisa.length + b.length); g.set(sisa); g.set(b, sisa.length); sisa = g; baca(); };
    w.onclose = () => { clearTimeout(batas); clearInterval(ping); if (ws !== w) return; const tadi = M.siap; M.siap = false; if (tadi) onUbah(); if (!mati) setTimeout(buka, jeda); jeda = Math.min(15000, jeda * 1.7); }; w.onerror = () => { };
  };
  M.kirim = (tujuan, o) => { if (M.siap && ws.readyState === 1 && ws.bufferedAmount < 8000) ws.send(paket(0x30, str(tujuan).concat(Array.from(te.encode(JSON.stringify(o)))))); };
  M.tutup = () => { mati = true; clearInterval(ping); try { ws.close(); } catch (e) { } }; buka();
}

const Sambung = {
  kode: '', onKode: null, onStatus: null, jalur: '',
  ruang: function (role, kode) {
    if (!window.WebSocket) return Promise.resolve(null);
    const S = this, tv = role === 'tv', set = window.RIMBA || {}, ns = 'rimba/' + (location.host.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'lokal') + '/', sesi = Math.random().toString(36).slice(2, 10);
    S.kode = /^\d{4}$/.test(kode || '') ? kode : String(1000 + Math.floor(Math.random() * 9000)); // TV memakai kode yang sama saat pindah permainan
    const saya = ns + S.kode + (tv ? '/tv' : '/hp'), dia = ns + S.kode + (tv ? '/hp' : '/tv');
    let mine = {}, other = null, lawan = '', lihat = 0, urut = 0, akhir = 0, fn = null, mati = false, pilih = null, rc = null, dc = null, rcT = 0, kirimT = 0, tunda = 0, status = ''; const mulai = Date.now(); S.jalur = '';
    const say = t => { if (t !== status) { status = t; if (S.onStatus) S.onStatus(t); } };
    const fire = () => { if (!fn || mati) return; const me = { peer: 'aku', isMe: true, sameTab: true, kind: 'viewer', presence: mine, updatedAt: 0 }; fn({ peers: other ? [me, { peer: 'dia', isMe: true, sameTab: false, kind: 'viewer', presence: other, updatedAt: Date.now() }] : [me] }); };
    const langsung = () => dc && dc.readyState === 'open';
    const terima = (o, lewat) => {
      if (mati || typeof o.s !== 'string') return; const kini = Date.now();
      if (o.s !== lawan) { if (lawan && kini - lihat < 2500 && !(o.b > (S.mulaiLawan || 0))) return; lawan = o.s; S.mulaiLawan = o.b || 0; akhir = 0; rcT = 0; tutupRtc(); }
      lihat = kini; if (lewat !== 'langsung') pilih = lewat; if (o.sdp) { sinyal(o.sdp); return; }
      if (typeof o.n === 'number') { if (o.n <= akhir) return; akhir = o.n; } const baru = !other; if (o.p && typeof o.p === 'object') other = o.p; if (baru) { say('ok'); kirim(true); } fire(); if (!tv && o.r) coba();
    };
    const relai = (Array.isArray(set.relai) && set.relai.length ? set.relai : RELAI_UMUM).map(u => new Mqtt(u, saya, terima, () => { if (relai.some(m => m.siap)) { if (!other) say(tv ? 'siap' : 'cari'); kirim(true); } else if (!langsung()) say('jaringan'); }));
    const bungkus = o => Object.assign({ s: sesi, b: mulai }, o);
    const kirim = paksa => {
      if (mati) return; const kini = Date.now(), p = () => bungkus({ n: ++urut, p: mine, r: !!window.RTCPeerConnection });
      if (langsung()) { S.jalur = 'langsung'; if (dc.bufferedAmount < 4000) dc.send(JSON.stringify(p())); return; }
      S.jalur = 'relai'; const sela = 62 - (kini - kirimT); if (!paksa && sela > 0) { if (!tunda) tunda = setTimeout(() => { tunda = 0; kirim(true); }, sela); return; } kirimT = kini; const o = p(); if (other && pilih && pilih.siap) pilih.kirim(dia, o); else relai.forEach(m => m.kirim(dia, o));
    };
    // Jalur langsung (WebRTC); kalau gagal, permainan tetap memakai perantara
    const tutupRtc = () => { try { if (dc) dc.close(); if (rc) rc.close(); } catch (e) { } dc = rc = null; };
    const kirimSdp = () => new Promise(ok => { const c = rc; if (c.iceGatheringState === 'complete') { ok(); return; } setTimeout(ok, 1800); c.onicegatheringstatechange = () => { if (c.iceGatheringState === 'complete') ok(); }; }).then(() => { if (rc && rc.localDescription && pilih) pilih.kirim(dia, bungkus({ sdp: { type: rc.localDescription.type, sdp: rc.localDescription.sdp } })); });
    const buatRtc = () => { tutupRtc(); rc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }); const c = rc; rcT = Date.now(); c.onconnectionstatechange = () => { if (c === rc && /failed|closed/.test(c.connectionState)) tutupRtc(); }; };
    const pakai = ch => { dc = ch; ch.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch (x) { return; } if (o && typeof o === 'object') terima(o, 'langsung'); }; ch.onopen = () => kirim(true); ch.onclose = () => { if (dc === ch) dc = null; }; };
    const coba = () => { if (!window.RTCPeerConnection || langsung() || Date.now() - rcT < 20000) return; try { buatRtc(); pakai(rc.createDataChannel('gerak', { ordered: false, maxRetransmits: 0 })); rc.createOffer().then(o => rc.setLocalDescription(o)).then(kirimSdp).catch(() => tutupRtc()); } catch (e) { tutupRtc(); } };
    const sinyal = d => { if (!window.RTCPeerConnection || !d || typeof d.sdp !== 'string') return; try { if (d.type === 'offer' && tv) { buatRtc(); rc.ondatachannel = e => pakai(e.channel); rc.setRemoteDescription(d).then(() => rc.createAnswer()).then(a => rc.setLocalDescription(a)).then(kirimSdp).catch(() => tutupRtc()); } else if (d.type === 'answer' && !tv && rc) rc.setRemoteDescription(d).catch(() => tutupRtc()); } catch (e) { tutupRtc(); } };
    const detak = setInterval(() => {
      const kini = Date.now(); if (other && kini - lihat > 3500) { other = null; tutupRtc(); say(tv ? 'siap' : 'cari'); fire(); }
      if (!relai.some(m => m.siap) && !langsung() && kini - mulai > 6000) say('jaringan'); else if (!tv && !other && kini - Math.max(mulai, lihat) > 9000) say('kode'); kirim(true);
    }, 1000);
    if (tv && S.onKode) S.onKode(S.kode);
    return Promise.resolve({ presence: p => { mine = Object.assign({}, mine, p); kirim(false); return Promise.resolve(); }, onPeers: f => { fn = f; setTimeout(fire, 0); return () => { fn = null; }; }, tutup: () => { mati = true; clearInterval(detak); clearTimeout(tunda); tutupRtc(); relai.forEach(m => m.tutup()); } });
  }
};
