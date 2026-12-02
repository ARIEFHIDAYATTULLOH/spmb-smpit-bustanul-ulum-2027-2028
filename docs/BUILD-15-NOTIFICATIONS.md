# BUILD 15 — Notifikasi dan Komunikasi Pendaftar

## Fitur
- Template pesan: pendaftaran diterima, revisi dokumen, dokumen terverifikasi, hasil seleksi diumumkan, dan pengingat daftar ulang.
- Petugas memasukkan nomor pendaftaran; sistem mengambil nama wali dan nomor telepon dari data pendaftar.
- Nomor Indonesia dinormalisasi menjadi format internasional untuk tautan `wa.me`.
- Pesan disiapkan dan disimpan sebagai `NotificationLog`, kemudian petugas membuka WhatsApp untuk meninjau dan mengirim manual.
- Status PREPARED, SENT, FAILED, CANCELLED; status SENT harus dikonfirmasi manual oleh petugas setelah pesan benar-benar dikirim.
- Riwayat mencatat pengguna pembuat, penerima, template, isi pesan, waktu, dan status; aktivitas penting masuk AuditLog.

## Batasan dan keselamatan
- Tidak ada pengiriman otomatis dan tidak ada kredensial/provider WhatsApp yang disimpan. Integrasi WhatsApp Business API belum dikonfigurasi.
- Membuka tautan WhatsApp tidak berarti pesan sudah terkirim. Petugas wajib memeriksa penerima dan isi pesan.
- Kontak wali adalah data pribadi; halaman dan API dibatasi untuk petugas terautentikasi. Riwayat menampilkan 100 aktivitas terbaru.
- Email channel disiapkan di enum untuk pengembangan berikutnya, tetapi pengiriman email belum tersedia.

## Migration
`prisma/migrations/20261117000301_build15_notifications/migration.sql`

## Validasi
Pemeriksaan statis dan integritas arsip dilakukan saat pembuatan. Prisma validate, migration deployment, typecheck penuh, lint, production build, dan uji WhatsApp/browser memerlukan instalasi dependensi dan lingkungan database, sehingga belum diklaim lulus.
