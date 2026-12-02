# BUILD 05 — Dashboard Verifikasi dan Manajemen Pendaftar

## Tujuan
Mengaktifkan alur operasional panitia untuk meninjau pendaftaran dan dokumen calon siswa SPMB SMP IT Bustanul Ulum tahun pelajaran 2027/2028.

## Fitur
- Daftar pendaftar dengan pencarian nama, nomor pendaftaran, NIK, dan NISN.
- Filter berdasarkan status pendaftaran.
- Ringkasan jumlah pendaftar per status.
- Detail calon siswa, orang tua/wali, dan sekolah asal.
- Daftar dokumen beserta status pemeriksaannya.
- Akses file melalui endpoint server yang memeriksa sesi petugas dan mengambil file dari bucket R2 privat. Tidak membuat URL publik.
- Aksi setujui, minta perbaikan, dan tolak dokumen.
- Catatan wajib minimal lima karakter untuk permintaan perbaikan atau penolakan.
- Riwayat verifikasi per pendaftar dan audit log aktivitas.
- Status pendaftaran otomatis menjadi VERIFIED ketika semua jenis dokumen wajib aktif sudah memiliki dokumen berstatus APPROVED.
- Dashboard memiliki tautan ke modul manajemen pendaftar.

## Hak akses
- SUPER_ADMIN, ADMIN, VERIFIKATOR: melihat daftar/detail, membuka file, dan melakukan keputusan verifikasi.
- PANITIA: tidak diberi akses ke modul daftar/detail verifikasi pada BUILD 05.
- Semua endpoint API melakukan pemeriksaan sesi dan role di sisi server.

## Endpoint
- `GET /api/admin/registrations` — pencarian, filter, pagination, ringkasan dokumen.
- `GET /api/admin/registrations/[registrationNumber]` — detail pendaftar.
- `PATCH /api/admin/registrations/[registrationNumber]/documents/[documentId]/review` — keputusan verifikasi dokumen.
- `GET /api/admin/documents/[documentId]/file` — mengambil file dari penyimpanan privat untuk petugas berwenang.

## Aturan status
- APPROVED: dokumen dinyatakan sesuai.
- NEEDS_REVISION: dokumen perlu diunggah ulang/diperbaiki; catatan wajib.
- REJECTED: dokumen ditolak; catatan wajib.
- Registration berubah ke UNDER_REVIEW saat dokumen mulai diperiksa.
- Registration berubah ke NEEDS_REVISION saat petugas meminta perbaikan.
- Registration berubah ke VERIFIED hanya jika seluruh tipe dokumen wajib aktif untuk tahun pelajaran tersebut telah memiliki dokumen APPROVED.
- Status VERIFIED tidak otomatis mengubah hasil seleksi atau status penerimaan.

## Catatan dan batasan
- BUILD 05 belum menyediakan tombol untuk mengubah data biodata pendaftar.
- Belum ada notifikasi WhatsApp/email kepada orang tua ketika dokumen diminta diperbaiki. Catatan revisi tampil di panel petugas dan endpoint status pendaftar publik perlu disempurnakan pada build lanjutan.
- Penggantian file dokumen belum dibuat sebagai workflow khusus; pendaftar masih dapat mengunggah file lagi melalui endpoint BUILD 04. Untuk evaluasi kelengkapan, sistem menggunakan unggahan terbaru per jenis dokumen. Unggahan baru mengembalikan status pendaftaran ke UNDER_REVIEW agar diperiksa ulang.
- Endpoint file memuat konten file ke memori server sebelum mengirimkannya. Cocok untuk batas file 5 MB yang ditetapkan BUILD 04; batas ini harus ditinjau jika ukuran dokumen diperbesar.
- Bucket Cloudflare R2 harus privat. Jangan aktifkan public bucket atau public custom domain untuk dokumen pendaftar.

## Validasi
Pemeriksaan struktur dan konsistensi file dilakukan secara statis. `npm install`, Prisma validate/generate, typecheck, lint, build, integrasi database/R2, dan pengujian browser belum dijalankan pada komputer target. BUILD 05 belum dinyatakan lulus uji produksi.
