# Timo Jelajah Rimba

Game gerakan badan untuk TV. Isi folder `web/` adalah situsnya; tidak ada proses build.

- `web/` : dipasang ke server apa adanya. Push ke `main` = tayang dalam sekitar 5 menit.
- `server/rimba-update.php` : skrip pembaruan, dijalankan cron di cPanel. Tidak ikut diperbarui otomatis.
- `web/pengaturan.js` : dipasang sekali saja, sesudah itu milik server dan tidak ditimpa.
- `web/versi.json` dibuat server. Halaman yang terbuka memeriksanya tiap menit dan memuat ulang sendiri saat tidak sedang dimainkan.

Membatalkan perubahan: revert commit-nya di GitHub, server ikut kembali.
