# BUILD 16 — Manajemen Dokumen, Arsip Digital, dan Backup Data

## Fitur arsip dokumen
- `/admin/arsip` untuk SUPER_ADMIN, ADMIN, dan VERIFIKATOR.
- Pencarian berdasarkan nama file, nama calon siswa, dan nomor pendaftaran.
- Filter status dokumen dan status arsip; hasil dibatasi 150 item per permintaan.
- Metadata arsip: waktu, petugas, dan alasan.
- ADMIN/SUPER_ADMIN dapat mengarsipkan atau memulihkan dokumen; setiap perubahan masuk AuditLog.
- Akses file tetap melalui endpoint server dan bucket R2 privat. Endpoint mengirim `no-store`, `nosniff`, attachment disposition, dan mencatat akses dokumen.

## Aturan retensi dan penghapusan
- Arsip bukan penghapusan. BUILD 16 tidak menghapus objek R2 atau baris dokumen.
- Retensi belum ditentukan karena sekolah harus menetapkan masa simpan sesuai kebijakan dan ketentuan yang berlaku.
- Tidak ada purge otomatis. Penghapusan permanen memerlukan prosedur terpisah, persetujuan pejabat berwenang, pemeriksaan referensi, serta backup terverifikasi.

## Snapshot backup
- `/admin/backup` hanya untuk SUPER_ADMIN.
- Endpoint `/api/admin/backups` menghasilkan snapshot JSON tabel operasional: tahun pelajaran, gelombang, calon siswa, wali, sekolah asal, pendaftaran, metadata dokumen, seleksi, hasil, daftar ulang, master tarif/diskon, tagihan, pembayaran, periode SPP, dan pengaturan publik sekolah yang telah ditentukan.
- Tidak menyertakan password hash, data sesi, token reset, token akses pendaftar, R2 object key, atau konten file biner.
- Snapshot mengandung data pribadi pendaftar dan wali. Simpan terenkripsi, batasi akses, dan jangan mengirim lewat kanal publik.
- Snapshot bukan dump PostgreSQL dan belum memiliki tombol restore otomatis. Pemulihan dilakukan oleh DBA melalui prosedur terkontrol pada database terpisah terlebih dahulu. File dokumen harus dipulihkan dari backup bucket R2 tersendiri.

## Migration
`prisma/migrations/20261117000400_build16_document_archive/migration.sql`

## Validasi dan batasan
- Pemeriksaan statis struktur, endpoint, otorisasi, dan integritas ZIP dilakukan saat paket dibuat.
- Prisma validate/generate, migration PostgreSQL, typecheck penuh, lint, production build, uji R2, dan uji browser belum diklaim lulus karena dependensi dan database belum disiapkan pada tahap ini.
