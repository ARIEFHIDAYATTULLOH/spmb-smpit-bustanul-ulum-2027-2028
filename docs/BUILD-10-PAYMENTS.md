# BUILD 10 — Modul Pembayaran dan Verifikasi

## Cakupan
- Penerbitan tagihan dari `FeeAssessment` berstatus `DRAFT` menjadi `ISSUED` oleh SUPER_ADMIN/ADMIN.
- Pencatatan pembayaran per komponen: SPP, bangunan, dan pangkal.
- Pembayaran SPP ditautkan ke periode bulan tahun pelajaran (Juli–Juni), dengan pencegahan duplikasi periode termasuk saat transaksi masih menunggu verifikasi.
- Status pembayaran: `PENDING_VERIFICATION`, `VERIFIED`, `REJECTED`.
- Verifikasi/penolakan pembayaran hanya oleh SUPER_ADMIN/ADMIN; pencatatan oleh SUPER_ADMIN/ADMIN/PANITIA.
- Riwayat pembayaran, jumlah terverifikasi, jumlah menunggu, dan sisa per komponen.
- Kelayakan diskon pelunasan ditandai jika SPP 12 periode dan nominal SPP setelah potongan khusus lunas, bangunan lunas, serta pangkal lunas.
- Audit log untuk penerbitan tagihan, pencatatan, verifikasi, dan penolakan.

## Aturan yang dipertahankan
- Potongan khusus hanya mengurangi SPP dan bangunan; pangkal tidak dipotong.
- Diskon pelunasan hanya mengurangi SPP dan bangunan setelah potongan khusus.
- Diskon pelunasan baru ditandai memenuhi syarat setelah 12 periode SPP terverifikasi, nominal SPP lunas, bangunan lunas, dan pangkal lunas.
- Nilai tarif dan diskon tetap berasal dari konfigurasi BUILD 09; tidak ada nominal contoh yang dimasukkan ke database.

## Batasan dan keputusan lanjutan
- Pencatatan bukti masih berupa metode, referensi, dan catatan manual. Upload bukti privat ke R2 belum disediakan pada BUILD 10.
- Status `settlementEligible` adalah penanda kelayakan. Pemberian diskon sebagai kredit/refund atau penyesuaian tagihan setelah semua kewajiban dibayar belum otomatis dilakukan. Mekanisme akuntansi tersebut perlu ditetapkan sebelum otomatisasi final agar diskon tidak tercatat ganda.
- Tidak ada integrasi payment gateway, mutasi bank, QRIS dinamis, WhatsApp, atau notifikasi otomatis.
- Pembayaran ditolak membebaskan periode SPP agar dapat dicatat ulang.
- Transaksi yang sudah diverifikasi tidak dapat diubah melalui endpoint ini. Koreksi memerlukan prosedur pembatalan/refund dengan audit terpisah.

## Endpoint
- `POST /api/admin/finance/assessment/issue`
- `GET /api/admin/finance/payments?registrationNumber=...`
- `POST /api/admin/finance/payments`
- `PATCH /api/admin/finance/payments/[paymentId]` dengan aksi `VERIFY` atau `REJECT`.

## Database
- Enum `PaymentComponent`, `PaymentMethod`, `PaymentStatus`.
- Model `PaymentTransaction`.
- Model `PaymentSppPeriod` dengan unique `(registrationId, monthCode)`.
- `FeeAssessment.issuedAt`.
- Migration: `20261117000100_build10_payments`.

## Status pengujian
Source assertions dan ZIP integrity diperiksa. Prisma validation, migration terhadap PostgreSQL aktual, TypeScript, ESLint, production build, API integration, serta browser E2E harus dijalankan pada lingkungan proyek sebelum deployment. Jangan menganggap BUILD 10 sudah production-ready hanya berdasarkan pemeriksaan source.
