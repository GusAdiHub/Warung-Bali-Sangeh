# PRD — Warung Bali Sangeh
Versi 0.1 | MVP
## Masalah dan tujuan
Pesanan khusus via WA/telepon dicatat di papan tulis; tulisan memudar, pesanan salah atau terlewat. Website memperkenalkan restoran spesialis gurame, sementara OMS mengganti papan tulis. Aplikasi kasir yang sudah ada tetap digunakan.
## Pengguna
Pengunjung anonim membaca informasi dan menghubungi WA/telepon. Kasir mencatat pesanan dan pembayaran. Pemilik mengelola operasional, konten, akses. Hak detail merupakan usulan pada TECH.md.
## Scope P0
- Publik: beranda, profil, menu kategori dan paket, aula, bazar, rayunan, galeri, kontak; jam buka 08.00–21.00 WITA, tutup Nyepi. CTA WA/telepon saja.
- OMS: login staf, dashboard jadwal, tambah/edit pesanan manual, pencarian/filter, status, kalender, detail, riwayat perubahan, catatan pembayaran DP/pelunasan, rekap bazar berdasarkan penukaran, pemeriksaan konflik aula.
- CMS: kategori, menu satuan/paket, harga, ketersediaan, foto, konten layanan, kontak, jam operasional dan galeri. Draft/publish; jangan publish konten belum diverifikasi.
## Di luar scope
Checkout, formulir pelanggan, tracking publik, akun pelanggan, reservasi meja online, POS/KDS, integrasi kasir, pembayaran online, QR kupon, dashboard organisasi, notifikasi otomatis, inventaris, delivery rayunan.
## Kriteria penerimaan produk
Pesanan WA/telepon dapat dicatat dan ditemukan kembali; pesanan lewat jadwal belum selesai tetap terlihat; rincian custom dan harga historis tidak berubah saat menu diubah; perubahan dan pembayaran dapat ditelusuri; rekap bazar hanya memakai kupon ditukar; tidak ada dua booking aula terkonfirmasi yang bertabrakan; publik tidak dapat membaca data internal atau melakukan pemesanan; CMS dapat memperbarui informasi tanpa kode.
## Ukuran keberhasilan usulan
Bandingkan jumlah pesanan hilang/salah sebelum dan setelah pilot, waktu input dan pencarian, persentase pesanan aktif tercatat. Belum ada baseline atau target resmi. Uji dengan pemilik/kasir sebelum produksi.

# Aturan bisnis
## Fakta terkonfirmasi
BR-01 Harga menu satuan/paket, bukan berat ikan. 8 meja lesehan dan 10 meja kursi; arti kapasitas 16 dewasa belum jelas. Aplikasi kasir dan printer struk sudah ada. Pembayaran tunai, QRIS, transfer.
BR-02 Pesanan khusus diterima via WA/telepon, dicatat staf. Data minimal historis: nama, tanggal pemesanan, tanggal pengambilan, rincian. Tambahkan kontak opsional/ sesuai kebutuhan, jam, kuantitas, catatan, pencatat.
BR-03 DP 50%, batal oleh pelanggan DP hangus; cakupan jenis pesanan dan pengecualian belum pasti. Tidak menerapkan DP otomatis pada semua layanan sebelum dikonfirmasi. Pembayaran dilakukan di luar sistem; catat nominal aktual.
BR-04 Rayunan tanpa minimum khusus, hanya ambil di restoran. Komponen dasar: gurame/pepes gurame, nasi, sambal sesuai permintaan, Aqua mini, sendok plastik, tisu, plecing kangkung, timun, tomat, satu menu tambahan sesuai permintaan (mis. yuyu/udang). Komposisi custom dan harga berdasarkan kesepakatan; simpan snapshot per varian paket.
BR-05 Aula satu ruangan, berbayar dalam paket dengan konsumsi, pemesanan langsung pemilik. Kapasitas belum diketahui.
BR-06 Bazar: organisasi mencetak kupon; penukaran tanggal tertentu; minimum dan harga/bagian berdasarkan kesepakatan pemilik. Restoran membagi hasil hanya berdasarkan kupon yang ditukarkan. Contoh 50.000/22.500 bukan tarif restoran. Tidak mengasumsikan aliran kas kupon tak ditukar atau pihak yang menagih.
BR-07 Buka 08.00–21.00 WITA setiap hari kecuali Nyepi. Tanggal Nyepi dimasukkan admin berdasarkan sumber resmi; jangan hardcode tanggal tahunan.
## Aturan sistem usulan
BR-08 Status pesanan: draft, confirmed, in_progress, ready, completed, cancelled. Aula/bazar dapat melewati ready (confirmed→in_progress→completed). Draft dapat diedit; konfirmasi mensyaratkan detail dan jadwal valid; pembatalan perlu alasan. Status terminal tidak diedit biasa; koreksi oleh pemilik dengan audit. Status pembayaran terpisah.
BR-09 Pesanan nonterminal melewati jadwal tetap tampil, dengan label terlambat; jangan auto selesai/hapus. Simpan waktu UTC, tampilkan Asia/Makassar. Jadwal di luar jam buka perlu keputusan pemilik, bukan auto reject tanpa kebijakan.
BR-10 Total dan uang menggunakan integer rupiah nonnegatif. DP target 50% jika berlaku; pembulatan rupiah ganjil belum disetujui. Simpan pembayaran aktual dan koreksi berjejak; hindari double entry melalui idempotency. Cegah pembayaran melebihi tagihan kecuali aturan kelebihan bayar disetujui. Pembatalan menyimpan histori; uang hangus tidak dianggap pelunasan; refund tidak otomatis.
BR-11 Reservasi aula terkonfirmasi memiliki interval mulai < selesai; interval [mulai,selesai) tidak boleh overlap dengan reservasi terkonfirmasi/aktif. Draft tidak mengunci. Buffer acara belum diketahui.
BR-12 Penukaran bazar dicatat jumlah per batch/tanggal atau referensi kupon fisik opsional. Jumlah positif, tanggal sesuai kesepakatan; koreksi beralasan dan diaudit. Jumlah valid = penukaran bersih. Bagian organisasi = jumlah valid × bagian per kupon; bagian restoran = jumlah valid × bagian restoran yang disepakati. Jangan label sebagai laba bersih restoran atau uang yang sudah dibayar. Jika tarif/bagian belum lengkap, tampilkan belum dapat dihitung. Tidak mengarang kode unik kupon fisik.
BR-13 Menu/harga/komposisi historis disalin saat dicatat; perubahan katalog tidak mengubah pesanan lama. Pesanan tidak hard-delete. Audit siapa, kapan dan apa yang berubah.

# Keputusan yang belum dikonfirmasi
Tidak menghalangi prototype; blok fitur produksi yang bergantung pada jawaban.

| ID | Pertanyaan | Perlakuan sementara |
|---|---|---|
| Q01 | Harga, paket, foto, logo, alamat, WA, sejarah restoran? | Draft/placeholder terlabel, tidak publish |
| Q02 | Kapasitas 16 dewasa per meja atau per area? Kapasitas aula? | Jangan tampil angka kapasitas sebagai fakta |
| Q03 | DP 50% untuk jenis apa, batas bayar, pembulatan, pembatalan restoran, kelebihan bayar? | DP policy nullable, jangan otomatis refund/hangus di luar aturan diketahui |
| Q04 | Bazar: aliran uang, kupon tidak ditukar, cara rekonsiliasi dan minimum (terjual/ditukar), satu atau beberapa tanggal? | Simpan kesepakatan, rekap valid saja; settlement manual |
| Q05 | Aula: durasi, buffer, biaya, paket, aturan pembatalan dan jam khusus? | Jangan hardcode; interval konflik tanpa buffer sebagai usulan |
| Q06 | Peran kasir untuk konfirmasi/koreksi pembayaran/bazar/aula? | RBAC konservatif, owner koreksi |
| Q07 | Apakah harga katalog tampil publik? Bahasa Inggris diperlukan? | Bahasa Indonesia; publish harga jika disetujui |
| Q08 | Jadwal pengambilan di luar jam buka, dan status selesai jika belum lunas? | Tampilkan warning, jangan tetapkan kebijakan final |
| Q09 | Hosting produksi, backup, retensi PII, perangkat kasir? | Staging saja sebelum review |
| Q10 | Ejaan menu “puyung hay” dan variasi/paket resmi? | Pertahankan sebutan sementara dalam draft |

## Inventaris menu awal (belum diverifikasi harga)
Gurame bakar, goreng, sup, nyat-nyat, pepes, asam manis; nila goreng; puyung hay; pepes patin; ayam goreng, bakar, penyet; plecing kangkung; sambal matah/goreng; es teh/es jeruk/teh hangat/jeruk hangat/soda gembira/es kelapa muda/Sprite/Teh Botol/Aqua; paket belum dirinci.
