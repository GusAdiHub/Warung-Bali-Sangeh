# UAT WBS-014

Pemilik dan kasir menjalankan skenario sesuai peran masing-masing. Gunakan nama, nomor, foto, dan transaksi dummy. Catat hasil serta temuan setiap peran di laporan ini atau kirimkan ke pemilik proyek.

## Lingkungan review lokal

Gunakan dependensi proyek dan PostgreSQL yang sudah tersedia untuk `make check`. Jalankan perintah pertama dari folder `backend` di terminal zsh. Masukkan kata sandi khusus sesi review saat diminta.

```zsh
read -rs 'UAT_PASSWORD?Kata sandi sementara UAT: '
WBS_E2E_PASSWORD="$UAT_PASSWORD" APP_ORIGIN=http://127.0.0.1:3100 .venv/bin/python -m tests.e2e_server
unset UAT_PASSWORD
```

Dari folder `frontend` di terminal kedua jalankan

```sh
API_ORIGIN=http://127.0.0.1:8100 npm run dev -- --hostname 127.0.0.1 --port 3100
```

Buka [dashboard review lokal](http://127.0.0.1:3100/dashboard). Masuk sebagai `dummy_owner` dan `dummy_cashier` pada dua profil browser dengan kata sandi sementara tadi. Keduanya berbagi data dalam klaster test PostgreSQL. Hentikan kedua server dengan Ctrl+C setelah review. Data dummy dalam klaster sementara dibersihkan ketika backend berhenti.

## Skenario review

| Peran | Langkah | Hasil yang diharapkan |
|---|---|---|
| Kasir | Buat pesanan WA dummy, muat ulang, cari nama dan tanggal WITA. Tambahkan dua varian Rayunan dengan jumlah dan harga berbeda. | Rincian dan varian tetap tersimpan. Jumlah nol ditolak. Jadwal lewat tetap terlihat selama aktif. |
| Pemilik | Konfirmasi pesanan dari draft. Buat dua reservasi aula yang bentrok dan satu dengan waktu mulai tepat saat reservasi pertama berakhir. | Reservasi bentrok tertahan. Jadwal bersebelahan dapat dikonfirmasi. |
| Kasir | Untuk tagihan Rp100.000, catat DP Rp50.000 dan periksa sisa. Batalkan pesanan dengan alasan. | Sisa Rp50.000 sebelum pembatalan. Setelah pembatalan, alasan dan DP masih bisa dibaca. |
| Pemilik dan kasir | Pemilik menyiapkan dan mengonfirmasi bazar dummy. Kasir mencatat 150 kupon pada tanggal kesepakatan dengan bagian organisasi Rp22.500 per kupon. Pemilik mengoreksi batch. | Bagian organisasi Rp3.375.000 sebelum koreksi. Setelah koreksi, jumlah valid dan rekap diperbarui, catatan awal dan alasan tetap terlihat. |
| Pemilik dan kasir | Pemilik memeriksa pratinjau foto dan menu dummy, lalu terbitkan dan arsipkan. Kasir memeriksa navigasi dan mencoba membuka CMS secara langsung. | Menu muncul setelah terbit dan hilang setelah arsip. Riwayat pesanan tetap. Kasir diarahkan kembali ke dashboard. |
| Pemilik dan kasir | Periksa ringkasan, filter tanggal dan jenis, buka detail dengan Enter dan tutup dengan Escape. Coba pada desktop dan layar ponsel. Periksa menu dan kontak situs publik. | Tombol dapat dicapai dengan keyboard, fokus detail kembali setelah ditutup, dan layar tidak bergeser horizontal. Tautan kontak memakai nomor dummy terbit bila tersedia. |

## Hasil review

| Peran | Tanggal dan perangkat | Hasil dan temuan |
|---|---|---|
| Pemilik | Menunggu review | Belum tercatat |
| Kasir | Menunggu review | Belum tercatat |
