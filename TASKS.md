# Backlog implementasi
WBS-001 sampai WBS-016 DONE. Produksi menunggu persetujuan pemilik. Baca PRD bagian terkait untuk setiap task; DESIGN hanya untuk UI (002,006,007,009–014 sesuai kebutuhan); TECH bagian terkait untuk setup/backend/test/deploy. Baca gambar hanya saat review visual. Jangan mark DONE tanpa bukti. P0 saja untuk MVP.

| ID | Task | Dependensi | Acceptance |
|---|---|---|---|
| WBS-001 | **DONE** — Bootstrap monorepo, lockfiles, env, Compose dev, CI/linter/test harness | — | make check tersedia dan CI smoke lulus |
| WBS-002 | **DONE** — Prototype visual publik dan dashboard dummy | 001 | screenshot 1440/390; sesuai DESIGN; tidak ada checkout; review pengguna wajib |
| WBS-003 | **DONE** — Schema + migrations + seed dummy | 001 | migrate fresh DB, constraints, T14 |
| WBS-004 | **DONE** — Auth/session/RBAC | 003 | T01,T13 auth |
| WBS-005 | **DONE** — Kontrak OpenAPI + order CRUD/status/audit | 003,004 | T02,T03,T05,T11,T17 |
| WBS-006 | **DONE** — UI papan pesanan, detail, form, filter | 002 approved,005 | T02,T03,T11,T15 |
| WBS-007 | **DONE** — Rayunan custom | 005,006 | T04,T05 |
| WBS-008 | **DONE** — Ledger DP/pelunasan dan pembatalan | 005,006 | T06,T07,T17; aturan DP yang belum pasti tidak dipaksakan |
| WBS-009 | **DONE** — Kalender dan aula | 005,006 | T08,T14 |
| WBS-010 | **DONE** — Bazar agreement + redemption + recap | 005,006 | T09,T10; settlement belum pasti tidak diotomasi |
| WBS-011 | **DONE** — CMS menu/konten/media | 004,003 | T12,T13 upload |
| WBS-012 | **DONE** — Integrasi website publik dengan CMS | 002 approved,011 | T12,T15; konten belum resmi unpublished |
| WBS-013 | **DONE** — Dashboard ringkasan dan hak akses final | 006–010 | angka berdasarkan query nyata, filter dan RBAC |
| WBS-014 | **DONE** — E2E, keamanan, aksesibilitas, UAT | 007–013 | T01–T15,T17 lulus; owner/cashier review |
| WBS-015 | **DONE** — Staging, backup/restore, runbook | 014 | T16; approval sebelum produksi |
| WBS-016 | **DONE** — Manajemen akun kasir oleh pemilik | 004,013 | Daftar staf, tambah, edit, reset kata sandi dan ubah status kasir. T01, T13 |

Status format: TODO / IN_PROGRESS / BLOCKED / DONE. Tambahkan bukti PR/command, keputusan, blocker di bawah ketika dikerjakan. WBS-002 adalah gate visual, bukan izin menambah scope. Deployment produksi di luar eksekusi otomatis.

## WBS-001 — DONE (14 Desember 2026)

- Pengguna menyetujui stack dan gate TECH.md. Monorepo, lockfile, contoh env, Compose dev, Makefile dan GitHub Actions untuk PR sudah dibuat. Build memakai Webpack karena sandbox melarang port internal Turbopack.
- `make check` lulus di proyek utama dan di salinan bersih setelah `make install` (macOS, Node 22.24.0, Python 3.12, CI=true). ESLint, Prettier, tsc, Ruff, mypy, build, Vitest (1), Pytest (1) dan Playwright (1) lulus.
- `pip check` dan `docker-compose --env-file .env.example config --quiet` lulus dengan Compose standalone v5.8.1. Kontainer tidak dijalankan.
- [GitHub Actions — Pemeriksaan WBS](https://github.com/GusAdiHub/Warung-Bali-Sangeh/actions/runs/49324060226) pada `main` commit `9210358` lulus. Job `smoke` berhasil menjalankan validasi Compose, `make install` dan `make check`. Tidak ada blocker tersisa.
- [Panduan lokal](README.md) diuji dengan aktivasi `backend/.venv` dan Uvicorn. `pip check` dan Pytest (1) lulus, `/api/v1/health` mengembalikan `{"status":"ok"}` dan `/docs` merespons HTTP 200.

## WBS-002 — DONE (14 Desember 2026)

- Prototipe statis di `/` dan `/dashboard`. Ilustrasi sementara, font lokal dari Fontsource dan ikon Lucide. Harga, alamat dan kontak belum dikonfirmasi. CTA WhatsApp mengarah ke keterangan kontak. Dashboard berisi data dummy tanpa penyimpanan.
- Bukti visual [publik 1440](docs/design/wbs-002/publik-1440.png), [publik 390](docs/design/wbs-002/publik-390.png), [dashboard 1440](docs/design/wbs-002/dashboard-1440.png) dan [dashboard 390](docs/design/wbs-002/dashboard-390.png).
- `make check` lokal lulus. Lint, format, typecheck, build, Vitest (1), Pytest (1) dan Playwright (5) termasuk keyboard, lebar halaman, navigasi, detail dummy dan pemeriksaan tanpa checkout.
- Pengguna menyetujui desain publik dan dashboard pada 14 Desember 2026. Verifikasi ulang `make check` lulus di salinan frontend sementara agar server pengembangan pengguna tetap berjalan.

## WBS-003 — DONE (14 Desember 2026)

- Migrasi Alembic `0001` dan seed dummy terpisah. Akun contoh nonaktif, konten tidak dipublikasikan, nilai yang belum diketahui tetap nullable. [Panduan lokal](README.md).
- PostgreSQL 16.15 sementara, database kosong. `python -m alembic upgrade head` dan `python -m app.seed` masing-masing dijalankan dua kali tanpa duplikasi. T14 lulus untuk pergantian tanggal dan tahun WITA serta Nyepi yang belum diatur dan yang diubah.
- Constraint diuji untuk snapshot menu, jumlah dan harga, riwayat, koreksi pembayaran, tanggal bazar dan benturan aula termasuk dua transaksi bersamaan.
- `make check` lokal lulus dengan salinan frontend sementara agar server pengguna tetap berjalan. Lint, format, typecheck, build, Vitest (1), Pytest (20), Playwright (5). `docker-compose --env-file .env.example config --quiet` lulus. Tidak ada blocker. Database non-tes tidak diubah.

## WBS-004 — DONE (15 Desember 2026)

- Login staf, profil sesi dan logout di `/api/v1/auth` serta akses `/dashboard`. Migrasi `0002` untuk batas login dan pencabutan sesi. [Persiapan pemilik lokal](README.md#login-staf-wbs-004) tanpa kredensial bawaan.
- Q06 tetap terbuka. Konfirmasi dan koreksi dibatasi ke pemilik. T01 dan T13 bagian autentikasi lulus, termasuk sesi kedaluwarsa, CSRF, pencabutan, identitas sesi dan izin pemilik/kasir. Akses CMS dan akun diuji melalui rute khusus tes. Upload tetap WBS-011.
- `pip check` dan `make check` lokal lulus memakai PostgreSQL sementara serta salinan frontend agar server pengguna tetap berjalan. Lint, format, typecheck, build, Vitest (1), Pytest (25), Playwright (5) termasuk login, muat ulang, dan logout pemilik 1440 px serta kasir 390 px. Tidak ada blocker. Migrasi dan pembuatan akun tidak dijalankan pada database pengguna.

## WBS-005 — DONE (15 Desember 2026)

- [Kontrak OpenAPI](backend/openapi.json), klien TypeScript dan API pesanan staf. Migrasi `0003` menyimpan asal WA/telepon opsional. Pembatalan beralasan tanpa hapus permanen. Audit dan koreksi administratif pesanan terminal khusus pemilik.
- T02, T03, T05, T11 dan T17 lulus di PostgreSQL sementara. Pencarian WITA setelah muat ulang, penanda terlambat, snapshot katalog, penolakan transisi dan konflik versi 409, total dan target DP nullable. Konfirmasi tetap khusus pemilik sesuai Q06 sementara.
- `npm ci` dan `make check` lokal lulus dengan salinan frontend sementara. Lint, format, sinkronisasi OpenAPI, typecheck, build, Vitest (1), Pytest (33), Playwright (6). Tidak ada blocker. Migrasi tidak dijalankan pada database pengembangan. Antarmuka pesanan tetap WBS-006.

## WBS-006 — DONE (15 Desember 2026)

- Papan staf `/dashboard/pesanan` memakai API pesanan. Daftar, filter, paginasi, detail, tambah/edit draft, transisi, pembatalan beralasan dan riwayat pemilik. Respons detail dan audit memuat nama staf. Ringkasan tetap dummy sampai WBS-013. Pembayaran aktual menunggu WBS-008.
- `make check` lokal lulus dengan PostgreSQL sementara dan salinan frontend. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (33), Playwright (10). T02, T03, T11 dan T15 untuk papan pesanan mencakup muat ulang, WITA, keterlambatan, konflik 409 dua tab, keyboard, tampilan kosong, memuat, gagal dan coba lagi.
- Bukti [daftar 1440](docs/design/wbs-006/pesanan-1440.png), [daftar 390](docs/design/wbs-006/pesanan-390.png), [form 1440](docs/design/wbs-006/form-1440.png), [form 390](docs/design/wbs-006/form-390.png), [detail 1440](docs/design/wbs-006/detail-1440.png), [detail 390](docs/design/wbs-006/detail-390.png). Tidak ada blocker pada WBS-006. Nomor WhatsApp publik masih menunggu konfirmasi Q01.

## WBS-007 — DONE (15 Desember 2026)

- Rayunan khusus ambil di warung. Setiap varian menyimpan nama, komposisi, jumlah dan harga kesepakatan. Draft boleh belum lengkap. Konfirmasi membutuhkan olahan gurame dan satu menu tambahan per varian. Skema lama mencukupi tanpa migrasi.
- T04 dan T05 lulus. Dua varian tetap terpisah setelah muat ulang dan edit, jumlah tidak valid ditolak, perubahan harga katalog tidak mengubah pesanan lama.
- `make check` lokal lulus dengan PostgreSQL sementara dan salinan frontend. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (35), Playwright (11). Tidak ada blocker.
- Bukti [form 1440](docs/design/wbs-007/form-1440.png), [form 390](docs/design/wbs-007/form-390.png), [detail 1440](docs/design/wbs-007/detail-1440.png), [detail 390](docs/design/wbs-007/detail-390.png).

## WBS-008 — DONE (15 Desember 2026)

- Detail pesanan mencatat DP dan pelunasan aktual, sisa tagihan dan riwayat. Koreksi penuh khusus pemilik menyimpan alasan dan referensi pembayaran asli. Migrasi `0004` membedakan DP dan pelunasan, jenis catatan lama tetap kosong.
- T06, T07, T17 lulus. Tagihan Rp100.000 dengan DP Rp50.000 menyisakan Rp50.000. Pengulangan, pelunasan bersamaan dan kelebihan bayar diuji. Pembatalan mempertahankan DP dan alasan tanpa otomatis lunas, hangus atau refund. Target DP opsional sesuai Q03. Pencatatan pembayaran menunggu total diketahui.
- `make check` lokal lulus dengan salinan frontend dan PostgreSQL sementara. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (39), Playwright (12). Tidak ada blocker. Migrasi belum diterapkan ke database pengembangan.

## WBS-009 — DONE (15 Desember 2026)

- Kalender bulanan dan agenda harian WITA di `/dashboard/kalender` dan `/dashboard/aula`. Pemilik mengatur tanggal Nyepi dan mengelola reservasi aula. Draft tidak mengunci. Durasi dan jeda antaracara tidak ditetapkan otomatis.
- T08 dan T14 lulus. Dua konfirmasi bersamaan untuk interval yang sama menghasilkan satu sukses dan satu 409. Jadwal bersebelahan diterima, pembatalan melepas jadwal. Pergantian tahun WITA dan Nyepi termasuk acara lintas hari diuji.
- `make check` lokal lulus dengan PostgreSQL sementara dan salinan frontend. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (42), Playwright (12). Tidak ada blocker atau migrasi baru.
- Bukti [desktop 1440](docs/design/wbs-009/aula-1440.png) dan [ponsel 390](docs/design/wbs-009/aula-390.png) menggunakan data dummy termasuk tanggal Nyepi.

## WBS-010 — DONE (15 Desember 2026)

- Di `/dashboard/bazar`, pemilik menetapkan kesepakatan dan mengoreksi batch dengan alasan. Staf mencatat penukaran pada tanggal yang disepakati. Rekap memakai jumlah bersih. Tarif yang belum lengkap ditandai belum dapat dihitung. Minimum tidak dipaksakan dan penyelesaian pembagian hasil tetap manual sesuai Q04.
- T09 dan T10 lulus. Contoh dummy 150 × Rp22.500 menghasilkan Rp3.375.000. Tanggal di luar kesepakatan ditolak, pencatatan ulang tidak menggandakan jumlah, dua koreksi bersamaan hanya mengurangi satu kali dan riwayat tetap tersimpan.
- `make check` lokal lulus dengan PostgreSQL sementara dan salinan frontend. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (44), Playwright (13). Tidak ada blocker atau migrasi baru.
- Bukti rekap dengan data dummy di [desktop 1440](docs/design/wbs-010/rekap-1440.png) dan [ponsel 390](docs/design/wbs-010/rekap-390.png).

## WBS-011 — DONE (15 Desember 2026)

- CMS pemilik di `/dashboard/cms` untuk kategori, menu satuan/paket, harga, ketersediaan, profil, layanan, kontak, jam, galeri dan foto. Draft, pratinjau, verifikasi sebelum terbit, tarik publikasi dan arsip menu. Integrasi halaman publik menunggu WBS-012.
- T12 dan T13 unggahan lulus. API publik menyembunyikan draft, harga internal dan foto tanpa publikasi aktif. Arsip mempertahankan snapshot pesanan. Pembatasan akses dan CSRF diuji. Pillow memvalidasi JPEG/PNG/WebP dan menghapus metadata. Batas teknis 5 MiB dan 20 megapiksel per foto.
- `make check` lokal lulus dengan salinan frontend dan PostgreSQL sementara. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (50), Playwright (14). Migrasi `0005` untuk versi, bagian konten dan berkas foto belum diterapkan ke database pengembangan. Tidak ada blocker.
- Bukti dummy [daftar 1440](docs/design/wbs-011/list-1440.png), [daftar 390](docs/design/wbs-011/list-390.png), [pratinjau 1440](docs/design/wbs-011/preview-1440.png), [pratinjau 390](docs/design/wbs-011/preview-390.png).

## WBS-012 — DONE (15 Desember 2026)

- Beranda menggunakan katalog CMS terbit untuk menu per kategori, profil, layanan, galeri, jam, dan kontak. WhatsApp dan telepon aktif jika nomor terbit tersedia. Placeholder foto tetap berlabel. Data resmi masih menunggu Q01.
- T12 dan T15 lulus. Perubahan draft, terbit, tarik publikasi dan arsip diverifikasi dari situs publik. Harga tersembunyi dan akses foto tercakup di tes API. Navigasi keyboard dan lebar 1440/390 diuji. Pemeriksaan browser tambahan memverifikasi pemuatan, respons 503, muat ulang dan katalog kosong.
- `make check` lulus dengan PostgreSQL sementara dan salinan frontend. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (51), Playwright (14). Migrasi `0006` menambahkan tujuan layanan dan nomor kontak opsional. Migrasi diuji pada database tes. Tidak ada blocker implementasi.
- Bukti visual dengan data dummy di [desktop 1440](docs/design/wbs-012/publik-1440.png) dan [ponsel 390](docs/design/wbs-012/publik-390.png).

## WBS-013 — DONE (15 Desember 2026)

- Ringkasan memakai PostgreSQL untuk empat angka, jadwal, pesanan terlambat, dan agenda aula serta bazar. Filter WITA dan jenis pesanan, paginasi, serta detail pesanan yang sama dengan papan staf.
- Pesanan aktif mencakup draft dan status berjalan. Belum lunas memakai total yang diketahui, dikurangi pembayaran bersih, dan mengecualikan pembatalan. Agenda mendatang menghitung pesanan aula/bazar aktif yang sudah dikonfirmasi dengan tanggal setelah tanggal pilihan.
- Ringkasan memerlukan sesi staf dan izin jadwal. Konfirmasi, koreksi, pengelolaan aula, CMS, pengaturan Nyepi, dan audit mengikuti pembatasan pemilik yang sudah berlaku sambil menunggu keputusan Q06.
- `make check` lulus dengan PostgreSQL sementara dan salinan frontend. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (52), Playwright (14). Uji WITA, jumlah nyata, pembatasan akses, dan pengembalian fokus keyboard lulus. Tidak ada migrasi baru atau blocker implementasi.
- Bukti data dummy di [desktop 1440](docs/design/wbs-013/ringkasan-1440.png) dan [ponsel 390](docs/design/wbs-013/ringkasan-390.png).

## WBS-014 — DONE (17 Desember 2026)

- `make check` lulus dengan PostgreSQL sementara dan salinan frontend. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (53), Playwright (14). `git diff --check` lulus.
- Bukti T01 dan T13 di `test_auth.py`, `test_cms.py` dan `test_admin_endpoints_require_session_and_owner`. Rute produksi menolak akses tanpa sesi dan tindakan pemilik dari kasir. Izin kelola akun dicakup oleh rute khusus tes. Referensi item milik pesanan lain dan koreksi ledger lintas pesanan ditolak.
- Bukti T02–T11, T14, dan T17 di `test_orders.py`, `test_schema.py`, `orders.spec.ts` dan `board.spec.ts`. Bukti T12 di `test_cms.py` dan `cms.spec.ts`. T15 mencakup navigasi keyboard, tampilan kosong/memuat/gagal, tautan kontak dari CMS, serta pemeriksaan desktop dan ponsel.
- Tautan lewati navigasi memindahkan fokus ke konten. Escape mengembalikan fokus ke tombol pembuka detail. Bukti [desktop 1440](docs/design/wbs-014/fokus-1440.png) dan [ponsel 390](docs/design/wbs-014/fokus-390.png).
- 15 Desember 2026. Saat itu masih menunggu hasil review pemilik dan kasir. [Panduan UAT](docs/uat-wbs-014.md) memuat cara menjalankan lingkungan dummy dan mencatat hasil. Saat itu WBS-015 menunggu WBS-014 selesai.
- Masukan UAT formulir pesanan ditindaklanjuti. Formulir menjelaskan isian draft dan konfirmasi. Pencarian staf mencocokkan bagian nama menu yang tersedia dan belum diarsipkan, lalu menyimpan snapshot katalog. Item manual tetap tersedia. Uji kasir di port 3100 pada lebar 390 piksel menemukan dua menu dummy saat mencari `ayam`. `make check` ulang lulus dengan PostgreSQL sementara, Vitest (3), Pytest (54), dan Playwright (14). Review pemilik dan kasir tetap menunggu hasil.
- Masukan UAT lanjutan. Hasil pencarian ditampilkan sebagai daftar menu dengan harga di kanan. Harga satuan katalog muncul saat item dipilih. Harga yang belum diisi ditandai. Kedua menu ayam dummy di UAT port 3100 menampilkan harga contoh dan telah diperiksa pada layar 390 piksel. `make check` lulus dengan Vitest (3), Pytest (54), dan Playwright (14).
- Masukan UAT formulir reguler ditindaklanjuti. Catatan pesanan opsional berada setelah daftar item. Catatan historis tetap terbaca di detail dan catatan internal staf diberi label tersendiri. Uji ponsel UAT serta `make check` lulus dengan Vitest (3), Pytest (54), dan Playwright (14).
- Masukan UAT pesanan reguler. Total mengikuti harga dan jumlah item, target DP otomatis 50% untuk total genap. Harga belum lengkap atau pembulatan belum pasti membiarkan nilai terkait kosong. Uji kasir 390 piksel dan `make check` lulus dengan Vitest (3), Pytest (54), dan Playwright (14). Review pemilik dan kasir masih ditunggu.
- DP pesanan reguler opsional. Pilihan Pakai DP aktif untuk pesanan baru. Draft tanpa target DP tetap tanpa target saat diedit. Uji kasir 390 piksel serta `make check` lulus dengan Vitest (3), Pytest (54), dan Playwright (14). Review pemilik dan kasir masih ditunggu.
- 17 Desember 2026. Pencarian menu menampilkan saran beserta harga di bawah kolom. Uji sentuh 390 piksel dan navigasi keyboard lulus. Dua proses paralel mengalami timeout saat membuka formulir Rayunan dan navigasi ponsel. `make check` lulus dengan Playwright satu pekerja (14), Vitest (3), dan Pytest (54). Review pemilik dan kasir masih ditunggu.
- 17 Desember 2026. Pemilik dapat mengetik isian paket per baris. Kasir melihat isian saat memilih menu dan di detail pesanan. Migrasi 0007 diterapkan di UAT dummy. Uji ponsel 390 piksel, riwayat isi paket, dan `make check` lulus dengan Vitest (3), Pytest (54), Playwright satu pekerja (14). Review pemilik dan kasir masih ditunggu.
- 17 Desember 2026. Pengguna mengonfirmasi UAT pemilik dan kasir belum selesai. WBS-014 tetap BLOCKED dan WBS-015 menunggu. Verifikasi ulang `make check` di salinan terisolasi lulus, termasuk lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (54), dan Playwright paralel (14). `git diff --check` lulus.
- 17 Desember 2026. Pengguna mengoreksi status sebelumnya dan mengonfirmasi WBS-014 selesai. Penutupan mengacu pada konfirmasi ini dan hasil `make check` terakhir di atas. Rincian UAT per peran belum dicatat terpisah. Kebutuhan perubahan fitur akan ditinjau di akhir proyek. WBS-015 siap dimulai.

## WBS-015 — DONE (17 Desember 2026)

- `make staging-smoke` lulus di staging HTTPS lokal dengan build Next.js, FastAPI dan PostgreSQL 16 sementara. Health, halaman publik, katalog, login, simpan dan baca draft dummy serta logout terverifikasi. Docker tidak tersedia di mesin ini. Tidak ada deployment eksternal.
- T16 lulus melalui `tests/test_recovery.py`. Backup terenkripsi 0,052 detik dan restore ke DB baru 0,125 detik pada sampel dummy kecil. Satu pesanan, item, pembayaran, audit, menu dan foto cocok beserta relasi dan byte foto. Arsip rusak dan target yang sudah ada ditolak. Durasi ini bukan target operasional.
- `make check` lulus di salinan terisolasi dengan port E2E 3110/8110. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (55), Playwright paralel (14). `bash -n backend/ops/recovery.sh` dan `git diff --check` lulus.
- [Runbook staging dan pemulihan](docs/runbook-wbs-015.md) mencakup verifikasi, rollback dan gangguan. Host, lokasi backup, jadwal, retensi, RPO/RTO dan produksi menunggu keputusan pemilik. Belum ada jadwal aktif.

## WBS-016 — DONE (17 Desember 2026)

- Pengaturan → Manajemen akun untuk pemilik di `/dashboard/pengaturan`. Daftar staf, tambah dan edit kasir, atur ulang kata sandi, nonaktifkan dan aktifkan kembali. Akun pemilik hanya ditampilkan. Menggunakan skema yang ada tanpa migrasi.
- T01 dan T13 di `backend/tests/test_accounts.py` dan `frontend/e2e/accounts.spec.ts` mencakup pembatasan akses, CSRF, konflik perubahan, nama pengguna unik, pencabutan sesi dan audit tanpa kata sandi. Bukti [desktop](docs/design/wbs-016/akun-1440.png) dan [ponsel](docs/design/wbs-016/akun-390.png).
- `make check` lulus di salinan terisolasi dengan port E2E 3110/8110. Lint, format, OpenAPI, typecheck, build, Vitest (3), Pytest (57), Playwright (15). `git diff --check` lulus. Belum diterapkan ke VM.

## Audit lokal 17 Desember 2026

- [Temuan, bukti dan rekomendasi](docs/audit-2026-12-17.md). `make check` pertama mengalami timeout pada dialog Tambah kasir. Pengulangan tanpa perubahan lulus dengan Vitest (3), Pytest (57) dan Playwright (15). `git diff --check` lulus.
- Pemeriksaan tambahan mereproduksi ketidaksesuaian harga saat menu berubah dan target DP di atas total. Konfigurasi VM, hak DB aktual dan jadwal backup perlu verifikasi. Belum ada perbaikan atau deployment dari audit ini.
