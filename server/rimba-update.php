<?php
/**
 * Pembaruan otomatis Timo Jelajah Rimba.
 * Dijalankan cron tiap 5 menit. Kalau branch main di GitHub berubah, isi folder web/ dipasang ke folder situs.
 *
 *   php rimba-update.php /home/AKUN/FOLDER-SITUS
 *
 * Taruh berkas ini DI LUAR folder situs. Repo privat: simpan token GitHub (Contents: Read-only)
 * sebagai satu baris di berkas rimba-token.txt di sebelah berkas ini.
 */
const REPO = 'sopostikteknologi/rimba';
const CABANG = 'main';
const JANGAN_TIMPA = ['pengaturan.js'];           // milik server: dibuat sekali, tidak pernah ditimpa
const WAJIB_ADA = ['index.html', 'game.js', 'sw.js', 'gerak/mesin.wasm', 'gerak/pose.json'];

if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
$catatan = __DIR__ . '/rimba-update.log'; $status = __DIR__ . '/rimba-update.json';
function catat($t) { global $catatan; $b = date('Y-m-d H:i:s') . '  ' . $t . "\n"; echo $b; if (is_file($catatan) && filesize($catatan) > 200000) file_put_contents($catatan, substr(file_get_contents($catatan), -50000)); file_put_contents($catatan, $b, FILE_APPEND); }
function gagal($t) { catat('GAGAL: ' . $t); exit(1); }
function ambil($url, $header, $ke = null) {
    $c = curl_init($url); $f = $ke ? fopen($ke, 'wb') : null;
    curl_setopt_array($c, [CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5, CURLOPT_CONNECTTIMEOUT => 20, CURLOPT_TIMEOUT => 240, CURLOPT_USERAGENT => 'rimba-update', CURLOPT_HTTPHEADER => $header, CURLOPT_PROTOCOLS => CURLPROTO_HTTPS, CURLOPT_REDIR_PROTOCOLS => CURLPROTO_HTTPS]);
    if ($f) curl_setopt($c, CURLOPT_FILE, $f); else curl_setopt($c, CURLOPT_RETURNTRANSFER, true);
    $r = curl_exec($c); $kode = curl_getinfo($c, CURLINFO_RESPONSE_CODE); $e = curl_error($c); if ($f) fclose($f);
    return [$r !== false && $kode === 200, $r, $kode ?: $e];
}
function hapusFolder($d) { if (!is_dir($d)) return; foreach (scandir($d) as $n) { if ($n === '.' || $n === '..') continue; $p = "$d/$n"; is_dir($p) && !is_link($p) ? hapusFolder($p) : unlink($p); } rmdir($d); }

$tujuan = rtrim($argv[1] ?? '', '/');
if ($tujuan === '' || !is_dir($tujuan)) gagal('folder situs tidak ditemukan. Contoh: php rimba-update.php /home/AKUN/FOLDER-SITUS');
if (realpath($tujuan) === realpath(__DIR__)) gagal('folder situs tidak boleh sama dengan folder tempat skrip ini.');
$tujuan = realpath($tujuan);
$kunci = fopen(__DIR__ . '/rimba-update.lock', 'c'); if (!$kunci || !flock($kunci, LOCK_EX | LOCK_NB)) exit(0); // pembaruan lain masih berjalan
foreach (['curl', 'zip'] as $x) if (!extension_loaded($x)) gagal("ekstensi PHP \"$x\" belum aktif. Nyalakan di cPanel > Select PHP Version.");

$lama = is_file($status) ? (json_decode(file_get_contents($status), true) ?: []) : [];
$token = is_file(__DIR__ . '/rimba-token.txt') ? trim(file_get_contents(__DIR__ . '/rimba-token.txt')) : '';

// 1. Commit terbaru, lewat protokol git biasa supaya tidak kena batas panggilan API GitHub
[$ok, $isi, $kode] = ambil('https://github.com/' . REPO . '.git/info/refs?service=git-upload-pack', $token ? ['Authorization: Basic ' . base64_encode("x-access-token:$token")] : []);
if (!$ok) gagal("tidak bisa membaca repo ($kode)." . ($kode == 401 || $kode == 404 ? ' Repo belum ada, atau privat dan tokennya salah.' : ''));
if (!preg_match('~([0-9a-f]{40}) refs/heads/' . preg_quote(CABANG, '~') . '\b~', $isi, $m)) gagal('branch ' . CABANG . ' belum ada di repo.');
$commit = $m[1];
if (($lama['commit'] ?? '') === $commit && ($lama['tujuan'] ?? '') === $tujuan && is_file("$tujuan/index.html")) exit(0); // tidak ada perubahan

// 2. Unduh tepat commit itu, lalu periksa sebelum menyentuh situs
$kerja = __DIR__ . '/rimba-kerja'; hapusFolder($kerja); mkdir($kerja, 0700); register_shutdown_function('hapusFolder', $kerja); $zip = "$kerja/a.zip";
[$ok, , $kode] = $token ? ambil('https://api.github.com/repos/' . REPO . "/zipball/$commit", ["Authorization: Bearer $token"], $zip) : ambil('https://codeload.github.com/' . REPO . "/zip/$commit", [], $zip);
if (!$ok) gagal("unduhan gagal ($kode). Dicoba lagi 5 menit lagi.");
$z = new ZipArchive; if ($z->open($zip, ZipArchive::CHECKCONS) !== true) gagal('berkas unduhan rusak. Dicoba lagi 5 menit lagi.');
$baru = [];
for ($i = 0; $i < $z->numFiles; $i++) {
    $n = $z->getNameIndex($i); $p = strpos($n, '/web/'); if ($p === false || strpos($n, '/') !== $p || substr($n, -1) === '/') continue; $rel = substr($n, $p + 5);
    if (!preg_match('~^[A-Za-z0-9_][A-Za-z0-9._-]*(/[A-Za-z0-9_][A-Za-z0-9._-]*)*$~', $rel) || preg_match('~\.(php\d*|phtml|phar|cgi|pl|sh)$~i', $rel)) gagal("nama berkas tidak diizinkan: $rel");
    $baru[$rel] = $i;
}
foreach (WAJIB_ADA as $w) if (!isset($baru[$w])) gagal("versi baru tidak lengkap ($w tidak ada). Situs dibiarkan seperti semula.");
foreach ($baru as $rel => $i) { $d = "$kerja/isi/$rel"; if (!is_dir(dirname($d))) mkdir(dirname($d), 0700, true); $s = $z->getFromIndex($i); if ($s === false || strlen($s) !== $z->statIndex($i)['size'] || file_put_contents($d, $s) !== strlen($s)) gagal("gagal mengekstrak $rel. Mungkin kuota hosting penuh."); }
$z->close();

// 3. Pasang hanya berkas yang berubah; index.html dan sw.js terakhir supaya halaman tidak setengah jadi
$urut = array_keys($baru); usort($urut, function ($a, $b) { $k = function ($x) { return $x === 'index.html' ? 2 : ($x === 'sw.js' ? 1 : 0); }; return $k($a) <=> $k($b); }); $ubah = [];
foreach ($urut as $rel) {
    $dari = "$kerja/isi/$rel"; $ke = "$tujuan/$rel"; if (is_file($ke) && (in_array($rel, JANGAN_TIMPA, true) || hash_file('sha256', $ke) === hash_file('sha256', $dari))) continue;
    if (!is_dir(dirname($ke)) && !mkdir(dirname($ke), 0755, true)) gagal('tidak bisa membuat folder ' . dirname($ke)); $tmp = "$ke.baru";
    if (!copy($dari, $tmp)) gagal("tidak bisa menulis $rel. Periksa izin folder atau kuota."); chmod($tmp, 0644); if (!rename($tmp, $ke)) gagal("tidak bisa mengganti $rel."); $ubah[] = $rel;
}
$hapus = []; foreach (($lama['tujuan'] ?? '') === $tujuan ? ($lama['berkas'] ?? []) : [] as $rel) if (!isset($baru[$rel]) && !in_array($rel, JANGAN_TIMPA, true) && is_file("$tujuan/$rel")) { unlink("$tujuan/$rel"); $hapus[] = $rel; }

// 4. Tanda versi: dibaca halaman yang sedang terbuka supaya memuat ulang sendiri
file_put_contents("$tujuan/versi.json.baru", json_encode(['v' => substr($commit, 0, 10), 'waktu' => date('c')])); rename("$tujuan/versi.json.baru", "$tujuan/versi.json"); chmod("$tujuan/versi.json", 0644);
file_put_contents($status, json_encode(['commit' => $commit, 'tujuan' => $tujuan, 'berkas' => array_keys($baru)]));
catat('Terpasang ' . substr($commit, 0, 10) . ': ' . count($ubah) . ' berkas diganti' . ($ubah && count($ubah) < 8 ? ' (' . implode(', ', $ubah) . ')' : '') . ($hapus ? ', dihapus: ' . implode(', ', $hapus) : ''));
