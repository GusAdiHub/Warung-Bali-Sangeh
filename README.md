# Warung Bali Sangeh

## Menjalankan proyek di macOS atau Linux

Mulai dari folder utama proyek di setiap terminal. Website publik dapat dibuka dengan frontend saja. Ringkasan dashboard masih berisi jadwal dummy. [Papan pesanan](http://localhost:3000/dashboard/pesanan) menggunakan data dari API dan memerlukan [login staf](#login-staf-wbs-004) dengan backend dan PostgreSQL. Endpoint kesehatan backend bisa diuji tanpa database.

### Terminal 1 — Frontend

Jika baru mengunduh proyek, jalankan `npm ci` di folder `frontend` sebelum `npm run dev`. Gunakan Node.js 22 seperti di CI.

```bash
cd frontend
npm run dev
```

Buka [website publik](http://localhost:3000) atau [dashboard](http://localhost:3000/dashboard). Jika port 3000 sedang digunakan, ikuti alamat yang ditampilkan Next.js.

### Terminal 2 — Backend

Jika `backend/.venv` sudah tersedia dan dependensi sudah terpasang, langsung jalankan perintah berikut dari folder utama proyek.

```bash
cd backend
source .venv/bin/activate
export APP_ENV=development PGDATABASE=wbs_dev APP_ORIGIN=http://localhost:3000
python -m uvicorn app.main:app --reload --reload-dir app --host 127.0.0.1 --port 8000
```

Aktivasi `venv` hanya berlaku di terminal tersebut. Untuk mengecek Python yang aktif, jalankan `which python` setelah aktivasi. Lokasinya harus berakhir dengan `backend/.venv/bin/python`.

- Buka [cek kesehatan API](http://127.0.0.1:8000/api/v1/health). Respons yang diharapkan adalah `{"status":"ok"}`.
- Buka [dokumentasi API FastAPI](http://127.0.0.1:8000/docs) untuk mencoba endpoint.
- Jika kedua server berjalan, [cek API melalui frontend](http://localhost:3000/api/v1/health) untuk menguji penerusan permintaan ke backend.

### Jika belum ada venv

Jalankan sekali dari folder utama proyek dengan Python 3.12.

```bash
python3.12 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.lock
```

Setelah itu, ikuti langkah Terminal 2. Jika hanya dependensi yang berubah, cukup ulangi perintah instalasi dari `requirements.lock`.

### Menghentikan server

Tekan `Ctrl+C` di terminal masing-masing. Di terminal backend, jalankan `deactivate` untuk keluar dari venv.

## Migrasi dan contoh data

Gunakan PostgreSQL 16. Migrasi dan seed dijalankan terpisah. Untuk pengembangan dengan Docker Compose, buat `.env` dari `.env.example` jika belum ada dan ganti kata sandi lokal. Dari folder utama proyek jalankan

```bash
docker compose up -d --wait db backend
docker compose exec backend python -m alembic upgrade head
docker compose exec backend python -m app.seed
```

Tanpa Compose, gunakan database pengembangan kosong `wbs_dev` yang sudah dibuat. Atur koneksi PostgreSQL melalui `PGHOST`, `PGPORT`, `PGUSER` dan autentikasi lokal. Pastikan koneksi mengarah ke server pengembangan. Dari folder utama proyek jalankan

```bash
cd backend
source .venv/bin/activate
export APP_ENV=development PGDATABASE=wbs_dev
python -m alembic upgrade head
python -m app.seed
```

Seed opsional hanya untuk `development/wbs_dev` atau `test/wbs_test`. Data contoh berupa draft, akun nonaktif tanpa kata sandi dan harga kosong. Menjalankan ulang seed tidak menimpa contoh yang sudah ada. Migrasi awal tidak menyediakan downgrade yang menghapus data.

### Tes database

Jalankan `make test` atau `make check` dari folder utama dengan pengguna biasa. Tes memerlukan `pg_config` dan biner server PostgreSQL (`initdb`, `pg_ctl`, `createdb`). Tes membuat klaster sementara melalui soket Unix privat, menjalankan migrasi dan seed, lalu menghentikan serta membersihkan klaster tersebut. Database pengembangan tidak digunakan.


## Login staf WBS-004

Jika beralih dari WBS-003, perbarui dependensi dan jalankan migrasi `0002` sebelum login. Untuk pengembangan lokal, pastikan koneksi PostgreSQL mengarah ke `wbs_dev` sesuai bagian migrasi. Dari folder utama proyek jalankan

```bash
cd backend
source .venv/bin/activate
export APP_ENV=development PGDATABASE=wbs_dev APP_ORIGIN=http://localhost:3000
python -m pip install -r requirements.lock
python -m alembic upgrade head
python -m app.init_owner
```

Perintah terakhir hanya untuk membuat pemilik pertama di database pengembangan. Masukkan nama pengguna dan kata sandi secara interaktif. Akun dummy tetap nonaktif. Jika pemilik aktif sudah ada, lewati langkah ini. Untuk backend Compose yang sudah diperbarui dan dimigrasikan, gunakan `docker compose exec backend python -m app.init_owner`.

Jalankan frontend dan backend, lalu buka [dashboard](http://localhost:3000/dashboard). Gunakan alamat browser yang sama persis dengan `APP_ORIGIN` tanpa garis miring akhir, termasuk port. Di luar pengembangan lokal, gunakan HTTPS. Jika frontend tanpa Compose dan backend di host lain, atur `API_ORIGIN` di server Next.js ke alamat backend yang tepercaya.

- `POST /api/v1/auth/login` menerima JSON berisi `username` dan `password`. Respons menyetel cookie sesi HttpOnly, Secure, SameSite Strict.
- `GET /api/v1/auth/me` mengembalikan identitas staf saat ini dan `csrf_token`. Untuk perubahan data yang terautentikasi, kirim token melalui header `X-CSRF-Token`. Permintaan POST memerlukan header Origin yang sesuai.
- `POST /api/v1/auth/logout` mencabut sesi aktif. Perubahan peran, status aktif, atau hash kata sandi mencabut seluruh sesi akun.
- Sesi berlaku delapan jam. Batas login per menit adalah lima percobaan per nama pengguna dan 60 per alamat klien yang terlihat oleh backend. Jika memakai proksi, beberapa pengguna dapat berbagi batas alamat tersebut.

`make e2e` menggunakan akun sementara pada klaster PostgreSQL uji. Tidak perlu menjalankan `init_owner` untuk tes otomatis.

## API pesanan staf WBS-005

Dari folder `backend` dengan venv aktif dan koneksi ke `wbs_dev` seperti di atas, jalankan `python -m alembic upgrade head` untuk menerapkan migrasi `0003`. Kolom `channel` menerima `whatsapp`, `phone`, atau `null` jika tidak diketahui.

Lihat [kontrak OpenAPI](backend/openapi.json) untuk rute `/api/v1/admin/orders`. Gunakan `q` untuk nama pemesan dan `date` untuk tanggal jadwal WITA. Kirim waktu dengan zona waktu dan sertakan `version` terbaru ketika mengubah pesanan. Jika menerima HTTP 409, periksa status dan muat ulang pesanan sebelum mengubahnya lagi. Pembatalan memakai `/transition` dengan status `cancelled` dan alasan.

Saat mengedit draft, abaikan `items` untuk mempertahankan seluruh rincian. Jika mengirim `items`, sertakan daftar lengkap. Gunakan `item_id` dan `quantity` untuk mempertahankan snapshot lama. Gunakan `menu_item_id` untuk menyalin nama dan harga katalog saat ini.

Klien TypeScript tersedia di [frontend/lib/api.ts](frontend/lib/api.ts). Setelah mengubah kontrak backend, jalankan `npm --prefix frontend run api:generate` dari folder utama. `make typecheck` memeriksa kesesuaian kontrak dan tipe yang dihasilkan.
