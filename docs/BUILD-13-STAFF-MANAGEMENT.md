# BUILD 13 — Manajemen Pengguna, Hak Akses, dan Penugasan

## Fitur
- Halaman admin `/admin/pengguna` untuk Super Administrator.
- Pembuatan akun PANITIA, VERIFIKATOR, dan ADMIN; email unik; kata sandi awal minimal 12 karakter dan disimpan dengan fungsi hash scrypt yang sudah digunakan sistem.
- Aktivasi/nonaktivasi akun, perubahan nama/peran, reset kata sandi, dan pencabutan seluruh sesi aktif saat akun dinonaktifkan atau kata sandi direset.
- Matriks hak akses per modul: DASHBOARD, REGISTRATION, VERIFICATION, SELECTION, RESULTS, REREGISTRATION, FINANCE, REPORTS, USERS, TASKS, AUDIT_LOG; level NONE, VIEW, EDIT, APPROVE, MANAGE.
- Penugasan staf dengan tipe, prioritas, tenggat, nomor pendaftaran opsional, deskripsi, dan status pekerjaan.
- Riwayat aktivitas dari AuditLog, termasuk aktor, waktu, jenis entitas, ID entitas, dan IP bila tersedia.
- Perlindungan agar akun tidak dapat menonaktifkan dirinya sendiri melalui API, serta pencegahan menonaktifkan satu-satunya Super Administrator aktif.
- Semua perubahan akun dan status tugas dicatat ke AuditLog.

## Database
- Enum `StaffModule`, `StaffPermissionLevel`, `StaffTaskType`, `StaffTaskStatus`.
- Model `StaffModulePermission` dengan unique constraint per user dan modul.
- Model `StaffTask` dengan relasi penugas dan pembuat.
- Migration `20261117000300_build13_staff_management`.

## Batasan implementasi
- Helper `hasModulePermission` dan `requireModulePermission` tersedia sebagai lapisan otorisasi modul.
- Endpoint lama BUILD 02–12 masih mempertahankan pemeriksaan peran yang sudah ada. Penerapan matriks izin ke seluruh endpoint lama perlu dilakukan per modul dan diuji pada tahap integrasi, agar tidak mengubah akses operasional yang sudah berjalan secara diam-diam.
- Akun baru diberi izin Dashboard saja. Super Admin/Admin tetap bypass izin modul sesuai model peran saat ini.
- Pengiriman kredensial awal dan reset kata sandi dilakukan administrator secara manual melalui kanal aman; belum ada email undangan atau alur reset mandiri.
- Riwayat aktivitas menampilkan 100 catatan terbaru; belum ada ekspor atau kebijakan retensi khusus.
- Penugasan tidak mengirim notifikasi WhatsApp/email dan belum otomatis mengubah status pekerjaan saat aktivitas pada modul terkait selesai.

## Validasi
- Pemeriksaan struktur file, route, skema, migration, dan static assertions dilakukan pada paket.
- Prisma validate/generate, typecheck penuh, lint, build Next.js, migrasi database, serta uji browser/integrasi belum dinyatakan PASS karena dependensi dan database belum dijalankan pada lingkungan instalasi pengguna.
