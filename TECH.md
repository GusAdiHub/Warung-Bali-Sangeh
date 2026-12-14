# Teknis (usulan; konfirmasi sebelum bootstrap)
Monorepo frontend/ Next.js TypeScript, Tailwind, shadcn/ui; backend/ FastAPI, SQLAlchemy, Alembic; PostgreSQL, Docker Compose. Versi stabil kompatibel dan lockfile; tanpa microservices/Redis. HTTPS same-origin /api/v1, DB private, media persisten. Route → service → DB; validasi server, typed OpenAPI client, error konsisten, request ID tanpa PII.
## Data dan API
UUID, timestamptz UTC (UI WITA), integer rupiah, FK/check/unique/index. Entitas: users, sessions, categories, menu_items, media, content (draft/published), orders, order_items (snapshot harga/nama/komposisi per varian), hall_bookings, bazaar_agreements, bazaar_dates, bazaar_redemptions, payments, audit_events, settings. Detail field diturunkan dari PRD saat WBS-003. Ledger pembayaran/penukaran append-only, koreksi beralasan dengan referensi entry awal, row lock dan idempotency key. Optimistic version edit (409). Aula exclusion constraint PostgreSQL untuk interval aktif, sinkron status atomik. Unknown != 0. Migration dan seed dummy unpublished.
API public GET konten/menu published saja; auth login/logout/me; admin orders CRUD/transition/audit, payment/reversal, calendar, hall, bazaar/redemption/reversal/summary, CMS draft/publish/media, users. Detail kontrak dibuat dengan OpenAPI dan diuji sebelum integrasi. Tidak ada endpoint order publik.
## Keamanan
Anonymous hanya published. Kasir kelola pesanan/jadwal, catat pembayaran/penukaran; owner juga CMS, akun, koreksi ledger, audit/konfigurasi (usulan). RBAC backend deny by default. Argon2id, sesi opaque hashed, cookie HttpOnly Secure SameSite, expiry/revoke, CSRF, rate limit login, HTTPS. Secret env nontracked, tanpa default credential. Upload JPEG/PNG/WebP, batas ukuran, decode, nama acak, strip metadata, tolak SVG/HTML. Minimalkan PII dan audit tanpa password/token. Backup terenkripsi.

# Pengujian dan quality gates
Usulan command repo (agent harus menyediakan script yang benar, bukan mengklaim sudah ada): `make lint`, `make format-check`, `make typecheck`, `make test`, `make build`, `make e2e`, `make check`. CI menjalankan gate pada PR. Frontend ESLint/Prettier/tsc/Vitest; backend Ruff/mypy/Pytest; Playwright; PostgreSQL nyata untuk integrasi concurrency/migration. Lock dependency dan environment test terpisah.

| ID | Skenario / hasil |
|---|---|
| T01 | Anonymous tidak dapat baca/ubah internal; cashier tidak bisa publish CMS/kelola akun |
| T02 | Buat pesanan WA manual, reload, cari nama/tanggal, data tetap ada |
| T03 | Nonterminal melewati jadwal tetap terlihat; terminal tidak dianggap overdue |
| T04 | Rayunan dua varian berbeda tersimpan akurat; quantity invalid ditolak |
| T05 | Harga katalog berubah, snapshot pesanan lama tetap |
| T06 | DP berlaku: total 100000, bayar 50000, sisa 50000; pembayaran ulang idempotent |
| T07 | Pembatalan menyimpan DP dan alasan, bukan otomatis lunas/refund |
| T08 | Dua konfirmasi aula overlap bersamaan: hanya satu sukses; interval bersebelahan valid |
| T09 | Bazar 150 ditukar × 22500 = 3375000, bukan jumlah dicetak/terjual; tarif dummy |
| T10 | Penukaran di luar tanggal ditolak, koreksi berjejak; concurrent reversal aman |
| T11 | Perubahan status invalid ditolak; stale version 409 |
| T12 | Draft CMS tidak publik; publish tampil; arsip menu tidak mengubah riwayat |
| T13 | Login/logout/expiry/CSRF/role/IDOR; upload salah ditolak |
| T14 | WITA tanggal pergantian hari, kalender, Nyepi configured |
| T15 | Desktop 1440/mobile 390, keyboard, loading/error/empty, WA link benar; tidak ada checkout |
| T16 | Backup/restore ke DB terpisah, verifikasi order/payment/audit/media |
| T17 | Total belum diketahui tidak ditampilkan Rp0; DP unknown tidak dipaksakan |

Acceptance: gate lulus, bukti command/test dan screenshot relevan dicatat; tidak skip tanpa persetujuan. UAT oleh pemilik/kasir dengan pesanan dummy sebelum produksi.

# Deployment dan operasional (usulan)
Dev lokal Docker Compose (frontend, backend, db). Staging Ubuntu VM/Proxmox melalui HTTPS dan Cloudflare Tunnel jika disetujui. Produksi belum dipilih. Jangan menjadikan server rumah sebagai satu-satunya layanan kritis tanpa review uptime, koneksi, listrik, keamanan dan pemulihan. POS lama tetap berjalan terpisah.

1. Build image terkunci, non-root bila memungkinkan, healthcheck, env secrets di server, DB private, reverse proxy same origin.
2. Backup sebelum migration; jalankan migration satu kali, smoke test login/public/order dummy. Rollback image; migration rollback hanya bila aman, jika tidak restore sesuai runbook.
3. Backup DB + media terjadwal terenkripsi ke lokasi terpisah; usulan harian dan retensi 30 hari, RPO/RTO perlu persetujuan. Uji restore ke staging, catat waktu dan verifikasi jumlah/relasi order/payment/audit/media.
4. Log error tanpa PII, pantau health, disk dan backup. Tidak ada notifikasi pelanggan otomatis. Jika internet/server gagal, catat sementara di kertas bernomor, masukkan kembali setelah pulih dan rekonsiliasi agar tidak duplikat.
5. Go-live setelah UAT, data menu/harga resmi, akun owner/cashier, kontak terverifikasi, backup berhasil, dan persetujuan pemilik. Tidak deploy otomatis dari Codex.
