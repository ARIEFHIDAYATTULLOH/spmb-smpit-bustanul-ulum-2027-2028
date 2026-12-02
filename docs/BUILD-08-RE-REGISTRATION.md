# BUILD 08 — Daftar Ulang Calon Siswa

## Cakupan
- Halaman publik `/daftar-ulang` untuk calon siswa yang telah diterima dan hasilnya sudah diumumkan.
- Verifikasi calon siswa menggunakan nomor pendaftaran dan kode akses pendaftaran (hash token diperiksa di server).
- Calon siswa dapat melihat status dan mengonfirmasi kesediaan daftar ulang.
- Dashboard admin `/admin/daftar-ulang` untuk daftar calon siswa diterima.
- Admin dapat mengatur apakah biaya daftar ulang diberlakukan, nominal biaya, status pembayaran, referensi pembayaran, catatan, dan status proses.
- Status `COMPLETED` hanya dapat ditetapkan jika biaya tidak diberlakukan atau pembayaran telah berstatus `PAID`.
- Perubahan admin dicatat dalam AuditLog.
- Saat selesai, status Registration berubah menjadi `RE_REGISTERED`.

## Database
Model `ReRegistration` diperluas dengan:
- `paymentRequired`, `feeAmount`, `paymentStatus`
- `paymentReference`, `paymentNotes`, `notes`
- `confirmedAt`, `reviewedAt`, `reviewerId`
Enum `ReRegistrationPaymentStatus` ditambahkan.

## Keamanan
- Endpoint publik memerlukan access code yang cocok dengan token hash aktif milik pendaftaran.
- Hasil harus berstatus `ACCEPTED` dan sudah dipublikasikan.
- Perubahan biaya dan status pembayaran hanya dapat dilakukan SUPER_ADMIN/ADMIN.
- Panitia dapat melihat daftar, tetapi tidak mengubah data keuangan/status.
- Kode akses tidak disimpan ulang dalam bentuk plaintext.

## Batasan BUILD 08
- Upload bukti pembayaran belum disediakan. Panitia dapat mencatat referensi dan hasil verifikasi pembayaran secara manual.
- Biaya dan tenggat daftar ulang masih menunggu keputusan sekolah.
- Belum ada notifikasi WhatsApp/email otomatis.
- Masa berlaku token akses berasal dari konfigurasi BUILD 04 (90 hari) dan perlu ditinjau terhadap jadwal pendaftaran aktual.
- Jika token kedaluwarsa, perlu alur reset/penerbitan token yang aman pada build berikutnya.

## Migrasi dan pengujian
Perubahan Prisma schema memerlukan migrasi database sebelum aplikasi dijalankan:
1. `npx prisma format`
2. `npx prisma validate`
3. Buat dan terapkan migration pada database development.
4. `npx prisma generate`
5. Jalankan typecheck, lint, build, dan integration/E2E tests.

Tidak ada klaim bahwa migrasi, typecheck, lint, production build, atau integrasi database telah lulus pada lingkungan ini.
