// Menyimpan game di perangkat supaya bisa dimainkan tanpa internet.
// Berkas kecil diambil dari internet dulu (pembaruan langsung terasa); berkas besar di gerak/ diambil dari simpanan,
// lalu diperiksa di latar belakang, jadi tidak ada nomor versi yang perlu dinaikkan.
const VERSI = 'rimba-4';
const BERKAS = ['./', 'index.html', 'hutan.html', 'padel.html', 'kamera.html', 'gaya.css', 'daftar.js', 'pengaturan.js', 'kendali.js', 'sambung.js', 'art.js', 'audio.js', 'vision.js', 'game.js', 'padel.js', 'padel-arena.js', 'pustaka/three.min.js', 'ikon/sampul-padel.jpg', 'ikon/sampul-hutan.jpg', 'manifest.webmanifest', 'pustaka/qrcode.js', 'pustaka/grandstander.woff2', 'ikon/ikon-192.png', 'ikon/ikon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSI).then(c => c.addAll(BERKAS.map(b => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.indexOf('rimba-') === 0 && x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/versi\.json$/.test(u.pathname)) return;
  e.respondWith(caches.open(VERSI).then(c => {
    const simpan = r => { if (r && r.status === 200) c.put(e.request, r.clone()); return r; }, ada = () => c.match(e.request, { ignoreSearch: true });
    if (u.pathname.indexOf('/gerak/') >= 0) return ada().then(r => { const segar = fetch(e.request, { cache: 'no-cache' }).then(simpan); if (!r) return segar; e.waitUntil(segar.catch(() => { })); return r; });
    return fetch(e.request, { cache: 'no-cache' }).then(simpan).catch(() => ada().then(r => r || Response.error()));
  }));
});
