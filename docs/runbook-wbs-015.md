# WBS-015 · Staging dan pemulihan

## Verifikasi rilis lokal

Gunakan salinan rilis terpisah dengan dependensi dari lockfile, pengguna biasa, PostgreSQL 16 lengkap dengan `pg_config`, OpenSSL 3 dan port lokal 8120 serta 3443 kosong. Jalankan dari akar proyek. Tentukan `OPENSSL_BIN` bila biner default adalah LibreSSL, misalnya `export OPENSSL_BIN="$(brew --prefix openssl@3)/bin/openssl"` di macOS.

```sh
make check
make staging-smoke
```

Perintah kedua membangun ulang Next.js dengan API di loopback, menjalankan FastAPI dan Next lewat HTTPS lokal, lalu memeriksa health, halaman publik, katalog, login, simpan dan baca draft dummy, serta logout. Klien mempercayai sertifikat sementara khusus tes. Proses dan klaster PostgreSQL sementara ditutup sesudah tes. Ini tidak mengaktifkan host publik.

## Staging persisten setelah host disetujui

1. Siapkan rilis terpisah dengan identitas revisi, lockfile, versi runtime dan salinan rilis sebelumnya. Gunakan akun layanan non-root, DB privat khusus staging dan data dummy. Simpan konfigurasi libpq di akun operator dan layanan backend (`PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSFILE` dengan mode 0600). Batasi akses jaringan. Jangan salin rahasia DB ke frontend.
2. Hentikan penulisan. Catat revisi Alembic saat ini. Untuk DB berisi data, jalankan backup dan verifikasi pemulihan di bawah sebelum migrasi. Hentikan rilis bila gagal. Jalankan migrasi sekali dari direktori rilis dengan akun migrasi.

   ```sh
   (cd backend && .venv/bin/python -m alembic upgrade head)
   API_ORIGIN=http://127.0.0.1:8120 npm --prefix frontend run build
   ```
3. Untuk staging loopback, sediakan sertifikat TLS tepercaya yang mencakup IP 127.0.0.1. Tetapkan `TLS_CERT` dan `TLS_KEY` berupa path absolut di lingkungan frontend. Kunci TLS terpisah dari kunci backup. Jalankan tiap proses dari akar rilis dalam sesi layanan masing-masing.

   ```sh
   (cd backend && APP_ENV=staging APP_ORIGIN=https://127.0.0.1:3443 .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8120 --no-access-log)
   (cd frontend && NODE_ENV=production API_ORIGIN=http://127.0.0.1:8120 node scripts/staging.mjs)
   ```
4. Periksa `/api/v1/health` dan `/api/v1/public/catalog` melalui origin HTTPS. Uji login akun staging terotorisasi, buat dan buka kembali draft dummy, lalu keluar. Bila akses memakai domain, samakan `APP_ORIGIN` dengan origin HTTPS eksternal dan verifikasi penerusan `/api/v1` di proxy. Tunggu persetujuan sebelum membuka akses eksternal atau tunnel.

## Backup terenkripsi

PostgreSQL memuat data aplikasi termasuk foto di `media.image_data`. Arsip tidak membawa sesi staf, kepemilikan objek atau hak akses DB. Siapkan ulang peran dan izin secara terpisah. Gunakan versi klien PostgreSQL yang sesuai dengan server. Periksa target dengan `psql -X -Atc 'SELECT current_database(),current_user'`.

Buat pasangan kunci khusus backup sekali di mesin pemulihan tepercaya, di direktori privat di luar repositori. Simpan kunci privat dan frasa sandi terpisah dari arsip. Salin hanya sertifikat publik ke mesin backup. Pertahankan kunci lama selama arsip terkait masih diperlukan.

```sh
umask 077
openssl req -x509 -newkey rsa:3072 -keyout backup.key -out backup.crt -subj /CN=wbs-backup
```

Di mesin backup, atur `BACKUP_CERT` ke sertifikat publik dan `BACKUP_DIR` ke volume terpisah yang sudah terpasang, privat, dan mendukung hard link. Jalankan dari akar rilis. Untuk pembandingan sebelum migrasi, bekukan penulisan sampai backup dan laporan sumber selesai.

```sh
set -eu
umask 077
archive="${BACKUP_DIR:?}/wbs-$(date -u +%Y%m%dT%H%M%SZ).cms"
bash backend/ops/recovery.sh backup "$archive"
psql -X -v ON_ERROR_STOP=1 -Atf backend/ops/verify.sql > "$archive.check"
```

Skrip mengalirkan `pg_dump` ke OpenSSL CMS AES-256-GCM. Catat waktu UTC, revisi, ukuran dan hasil. Lindungi laporan pembanding dan arsip dari perubahan. Untuk jadwal rutin, jalankan blok backup dengan scheduler server dari direktori rilis dan lingkungan operator. Usulan harian dan retensi 30 hari menunggu keputusan pemilik bersama RPO/RTO. Belum ada jadwal atau penghapusan otomatis. Jika penulisan aktif saat backup, laporan sesudah dump dapat berbeda. Ulangi pembandingan saat penulisan dihentikan.

## Restore dan rollback

1. Ambil arsip dan laporan dari sumber tepercaya. Gunakan klaster pemulihan privat, akun dengan izin membuat DB dan variabel libpq sesuai klaster itu. Tetapkan `PGDATABASE` ke DB pemeliharaan yang ada, `archive` ke path arsip, `BACKUP_CERT` dan `BACKUP_KEY` ke pasangan yang sesuai. Arahkan `TMPDIR` ke ruang privat terenkripsi atau tmpfs yang cukup untuk dump terdekripsi. Periksa disk sebelum mulai.
2. Jalankan dari akar rilis. Nama target baru wajib berawalan `wbs_restore_`. Skrip memeriksa autentikasi sebelum membuat DB, menolak nama yang sudah dipakai dan memulihkan dalam satu transaksi. Bila gagal, biarkan target terisolasi untuk pemeriksaan. Jangan timpa DB aktif.

   ```sh
   set -eu
   umask 077
   target="wbs_restore_$(date -u +%Y%m%d_%H%M%S)"
   time bash backend/ops/recovery.sh restore "$archive" "$target"
   psql -X -v ON_ERROR_STOP=1 -d "$target" -Atf backend/ops/verify.sql > "$TMPDIR/$target.check"
   diff -u "$archive.check" "$TMPDIR/$target.check"
   ```
3. Pastikan revisi, jumlah pesanan, item, pembayaran, audit, media, tautan menu dan SHA-256 foto cocok. Jumlah relasi yatim dan media rusak harus nol. Periksa satu detail pesanan beserta pembayaran dan auditnya serta buka foto dari katalog. Catat durasi, selisih dan hasil uji. Uji otomatis T16 memakai `make test` dengan data dummy di DB terpisah.
4. Bila rilis gagal, tahan penulisan dan kembali ke artefak sebelumnya jika skema kompatibel. Jika tidak kompatibel, pertahankan DB lama, pulihkan arsip pra-migrasi ke DB baru dan cocokkan transaksi setelah backup. Setelah verifikasi dan persetujuan operator, alihkan koneksi ke hasil restore dengan izin yang benar, mulai ulang layanan dan ulangi smoke. Hindari downgrade yang belum diuji.

## Gangguan dan persetujuan

Pantau status proses, health, akses katalog, ruang disk, waktu dan hasil backup terakhir. Jika gagal, catat waktu, kode status dan ID permintaan tanpa data pelanggan, token atau isi formulir. Bila layanan terputus, catat pesanan di kertas bernomor, lalu cocokkan transaksi dan masukkan yang belum tercatat setelah pulih. POS lama tetap berjalan.

Produksi memerlukan persetujuan pemilik, UAT, menu dan harga resmi, akun pemilik dan kasir, kontak terverifikasi, serta bukti pemulihan. Hosting, jadwal dan retensi perlu dikonfirmasi. Panduan ini tidak menjalankan deployment.
