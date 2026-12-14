# Spesifikasi desain
Referensi yang disukai: `docs/design/reference-approved.png`. Gunakan sebagai arah, bukan screenshot untuk ditiru piksel demi piksel. Logo, foto, harga, tanggal, data pelanggan di referensi adalah ilustrasi. Ikon notifikasi pada gambar bukan scope. Jangan menambah POS atau pesanan makan di tempat.
## Arah
Modern Balinese Heritage: editorial, hangat, realistis, profesional. Hindari AI-slop: tekstur kertas sintetis, ornamen pura/bunga berlebihan, gradient dekoratif, kartu bertumpuk, shadow berat, ikon raksasa, badge berlebihan, gambar makanan palsu yang dipasarkan sebagai asli. Nuansa Bali dari fotografi, material, warna dan aksen kecil.
## Token usulan
Forest #293D30; ivory #F5F0E5; muted gold #B69760 (aksen, bukan teks kecil); terracotta #8D513B; charcoal #252521. Dashboard: surface putih/off-white, border netral, teks gelap; status dengan teks + warna kontras. Font publik Cormorant Garamond judul, Plus Jakarta Sans isi; dashboard Plus Jakarta Sans seluruhnya. Fallback serif/sans. Spacing 4/8/12/16/24/32/48/64/96; radius 6–12, shadow minimal. WCAG AA kontras dan fokus keyboard; target sentuh ~44 px.
## Publik desktop
Header wordmark sementara, navigasi Beranda/Menu/Aula/Bazar/Rayunan/Tentang/Kontak, CTA WA. Hero foto gurame asli, judul besar singkat, deskripsi, CTA lihat menu dan hubungi. Strip empat layanan sederhana tanpa kartu berlebihan. Menu unggulan 4 kolom dengan foto, nama, harga terverifikasi. Section aula dengan foto lebar + teks; bazar dan rayunan dengan layout editorial; galeri; footer kontak/jam/lokasi terverifikasi. Jangan tampilkan alamat atau foto stok sebagai fakta.
## Publik mobile
Header compact dengan menu, hero teks dan foto tidak menutupi wajah makanan, CTA mudah disentuh, daftar 1–2 kolom, navigasi keyboard dan screen reader, tidak overflow horizontal.
## Dashboard desktop
Sidebar 220–240 px: Ringkasan, Pesanan, Kalender, Aula, Bazar, Rayunan, Menu & Konten, Pengaturan (sesuai hak). Header judul, tanggal WITA, pengguna. Ringkasan 4 angka sederhana: aktif, hari ini, belum lunas, acara mendatang. Tombol tambah pesanan di atas tabel jadwal. Tabel waktu, pemesan, jenis, detail, status, aksi. Pesanan overdue terlihat di atas. Panel kalender/agenda mendatang. Tidak ada notifikasi otomatis.
## Halaman internal
Daftar pesanan: search, filter tanggal/jenis/status, pagination, empty/loading/error. Detail: data, rincian, pembayaran, timeline audit. Form: bagian data umum, rincian jenis, jadwal, harga, catatan; validasi inline dan konfirmasi pembatalan. Kalender: bulan/agenda, konflik aula. Bazar: detail kesepakatan, batch penukaran, rekap. CMS: daftar, editor, preview/publish. Mobile: sidebar drawer, tabel menjadi daftar ringkas, aksi utama mudah dijangkau.
## Gate visual
Sebelum membangun backend penuh, buat prototype UI statis dengan data dummy terlabel; capture viewport desktop 1440 dan mobile 390 untuk review pengguna. Jangan lanjut integrasi visual final sebelum feedback. Gunakan foto resmi saat diberikan; placeholder netral sampai tersedia.
