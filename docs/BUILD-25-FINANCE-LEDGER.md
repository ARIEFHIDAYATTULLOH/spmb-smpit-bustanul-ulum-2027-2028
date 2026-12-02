# BUILD 25 - Financial Ledger & Reconciliation

## Tujuan
Membuat jejak buku besar pembayaran yang bersifat append-only untuk peristiwa verifikasi dan pembatalan pembayaran. Catatan pembayaran sumber tetap berada di `PaymentTransaction`; ledger adalah jejak finansial yang dapat direkonsiliasi.

## Perilaku
- Saat pembayaran berubah dari `PENDING_VERIFICATION` menjadi `VERIFIED`, transaksi yang sama menambahkan `PAYMENT_VERIFIED` dengan nilai positif.
- Saat pembayaran `VERIFIED` dibatalkan menjadi `VOIDED`, transaksi yang sama menambahkan `PAYMENT_VOIDED` dengan nilai negatif.
- Unique key `(paymentId, eventType)` mencegah peristiwa ledger yang sama tercatat dua kali.
- Relasi payment dan registration memakai `ON DELETE RESTRICT`; ledger tidak ikut terhapus karena penghapusan data induk.
- Penolakan pembayaran tidak membuat entri ledger karena tidak ada kas yang diakui.

## Rekonsiliasi
`GET /api/admin/finance/reconciliation` bersifat read-only. Endpoint membandingkan total VERIFIED dikurangi VOIDED dengan nilai net ledger per komponen (SPP, BUILDING, PANGKAL). Ia juga menandai pembayaran verified lama yang belum punya ledger, pembatalan tanpa reversal, dan entri ledger yatim.

## Data historis
Pembayaran yang telah VERIFIED sebelum BUILD 25 tidak otomatis di-backfill. Status rekonsiliasi akan menunjukkan data tersebut sebagai `legacyVerifiedWithoutLedger` dan `REVIEW_REQUIRED`. Lakukan backfill terkontrol setelah backup dan validasi daftar transaksi. Jangan mengedit atau menghapus ledger untuk menutupi selisih.

## Migration
Migration `20261117000500_build25_finance_ledger` menambahkan enum, tabel, unique index, index pencarian, dan foreign keys. Jalankan hanya setelah baseline dan urutan migrasi telah direkonsiliasi. BUILD 20-22 mencatat bahwa baseline fresh-install dan konflik timestamp migrasi lama masih perlu dibereskan.

## QA
Jalankan `npm run test:all` untuk pemeriksaan statis. Validasi runtime memerlukan `npm ci`, `npx prisma validate`, `npx prisma generate`, migration pada PostgreSQL QA, lalu uji VERIFY/VOID dan rekonsiliasi melalui aplikasi.
