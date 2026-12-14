# Instruksi Codex
- Baca TASKS.md untuk task aktif. Baca hanya bagian dokumen yang relevan: PRD.md untuk scope/aturan bisnis; DESIGN.md untuk UI; TECH.md untuk backend, keamanan, testing dan deployment. Jangan baca semua file atau seluruh repo setiap task. Lihat referensi gambar hanya untuk task visual.
- Sumber kebenaran: PRD untuk bisnis, DESIGN untuk visual, TECH untuk teknis, TASKS untuk status. Konflik atau aturan belum pasti: laporkan, jangan menebak. Gunakan draft/nullable dan blok aksi yang membutuhkan keputusan. Jangan mengarang data restoran.
- Kerjakan satu task yang diminta; periksa kode terkait, perubahan minimal, gunakan ulang komponen. Jangan tambah fitur/dependensi tanpa alasan. Tidak ada pemesanan online, POS baru, integrasi kasir, payment gateway, akun pelanggan, QR kupon, notifikasi otomatis.
- Jalankan lint, format, typecheck, tes relevan dan build sesuai task. Jangan skip tes, melemahkan validasi atau menandai DONE tanpa bukti. Jalankan make check sebelum milestone; e2e untuk alur terkait.
- Migration wajib untuk perubahan DB; jangan reset data non-test, membuka secret atau deploy tanpa izin. Data tes harus dummy.
- Catat status, bukti tes dan blocker singkat di TASKS.md. Hanya update dokumen sumber jika ada keputusan disetujui. Stop setelah task selesai; WBS-002 wajib review visual sebelum integrasi.
- Bahasa UI/dokumen Indonesia. Jawaban ringkas: perubahan, tes aktual, blocker, task berikutnya. Jangan mengulang isi dokumentasi.
