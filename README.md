# Main Gerak

Kumpulan permainan gerakan badan untuk TV. Isi folder `web/` adalah situsnya; tidak ada proses build. Push ke `main` = tayang dalam sekitar 5 menit.

| Berkas | Isi |
|---|---|
| `web/index.html`, `web/daftar.js` | Halaman utama dan daftar permainan |
| `web/hutan.html`, `game.js`, `art.js` | Timo Jelajah Rimba |
| `web/padel.html`, `padel.js`, `padel-arena.js` | Padel Kilat (3D, three.js) |
| `web/kamera.html` | Halaman HP sebagai kamera, dipakai semua permainan |
| `web/kendali.js` | Bagian bersama: kamera, sambungan TV dan HP, remote, pembaruan otomatis |
| `web/vision.js`, `gerak/` | Pengenal gerak badan |
| `web/sambung.js`, `pengaturan.js` | Jalur pesan HP ke TV |
| `server/rimba-update.php` | Skrip cron di cPanel; tidak ikut diperbarui otomatis |

## Menambah permainan
1. Buat `web/nama.html` dan skripnya. Muat `kendali.js`, panggil `Kendali.siap({ id, np, setNp, di, mulai, jeda, rumah })`, lalu baca `Kendali.inp[0]` tiap frame: `x` posisi, `j` lompat, `d` jongkok, `h` pukul, `s` ayunan, `e` tenaga gerak, `a` lengan, `l` kaki.
2. Tambahkan satu baris di `web/daftar.js` dan gambar sampul 1400x900 di `web/ikon/`.
3. Tambahkan nama berkasnya di daftar `BERKAS` pada `web/sw.js` supaya bisa dimainkan offline.

`web/index.html`, `web/game.js`, `web/sw.js`, `web/gerak/mesin.wasm`, dan `web/gerak/pose.json` harus selalu ada: skrip server menolak versi yang tidak memilikinya.

`web/pengaturan.js` dipasang sekali saja, sesudah itu milik server. Membatalkan perubahan: revert commit-nya di GitHub.
