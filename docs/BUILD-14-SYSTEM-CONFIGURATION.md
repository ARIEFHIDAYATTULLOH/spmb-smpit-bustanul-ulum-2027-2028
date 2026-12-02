# BUILD 14 — Pengaturan Sistem dan Konfigurasi SPMB

## Cakupan
- Panel `/admin/pengaturan` untuk SUPER_ADMIN dan ADMIN.
- Identitas sekolah dan kontak publik disimpan melalui `SiteSetting` dengan prefiks `public.*`.
- Pengaturan tahun pelajaran aktif, nama, kode, dan kuota total.
- CRUD gelombang secara aman melalui pembuatan dan pengubahan; gelombang yang dikeluarkan dari formulir diarsipkan agar referensi pendaftaran lama tidak rusak.
- Persyaratan dokumen per tahun pelajaran: label, keterangan, wajib/tidak, aktif/nonaktif, ukuran maksimum (maksimum sistem tetap 5 MB), serta MIME yang diizinkan.
- Pengumuman dapat dibuat, diedit, dipublikasikan, atau dibatalkan publikasinya. Pengumuman yang sudah ada tidak dihapus secara fisik.
- Halaman publik jadwal, persyaratan, pengumuman, header, dan footer membaca konfigurasi yang aktif.
- API pendaftaran mengambil tahun pelajaran aktif tanpa mengunci kode `2027/2028`; nomor pendaftaran menggunakan empat digit tahun ajaran, misalnya `SPMB2728-...`.
- Perubahan konfigurasi dicatat di `AuditLog`.

## Endpoint
- `GET /api/admin/system-config`: mengambil konfigurasi publik dan tahun pelajaran aktif.
- `PUT /api/admin/system-config`: menyimpan identitas sekolah, tahun aktif, gelombang, persyaratan, dan pengumuman dalam transaksi.

## Aturan keselamatan data
- Tidak ada penghapusan fisik gelombang atau pengumuman melalui panel ini.
- Gelombang lama diarsipkan, pengumuman lama dibatalkan publikasinya.
- Kode tahun pelajaran tidak dapat diubah jika sudah memiliki pendaftaran.
- ID gelombang dan pengumuman yang diedit diverifikasi agar milik tahun pelajaran yang sedang dikelola.
- Satu tahun pelajaran aktif dipertahankan ketika administrator mengaktifkan tahun lain.
- Biaya pendaftaran tetap gratis Rp0, sesuai keputusan proyek. Konfigurasi ini tidak mengubah aturan biaya daftar ulang atau tarif pendidikan.
- Kuota kosong berarti belum ditetapkan, bukan kuota nol.

## Batasan
- Panel mengelola satu tahun pelajaran aktif pada satu waktu. Tombol Tahun Baru membuat tahun pelajaran baru dan menjadikannya aktif; data historis tahun sebelumnya tetap tersimpan.
- Persyaratan dokumen dibatasi pada jenis enum yang sudah tersedia di database.
- Batas unggah sistem tetap 5 MB, sehingga panel tidak menerima konfigurasi di atas 5 MB.
- Pengaturan identitas publik diterapkan pada header/footer. Nama sekolah di beberapa judul metadata dan label internal admin masih menggunakan teks bawaan.
- Pengujian integrasi dengan PostgreSQL, Prisma Client, Cloudflare R2, serta browser belum dilakukan pada tahap build ini.

## Migrasi
Tidak ada perubahan schema Prisma pada BUILD 14, sehingga tidak ada migration baru. Pastikan migration BUILD 13 sudah diterapkan sebelum menjalankan aplikasi kumulatif.
