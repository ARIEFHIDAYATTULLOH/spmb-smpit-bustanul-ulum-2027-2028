# BUILD 26 — Financial Dashboard & Cash Flow Monitoring

## Cakupan
- Halaman `/admin/arus-kas` untuk ringkasan arus kas berbasis `FinanceLedgerEntry`.
- API `GET /api/admin/finance/cashflow` dengan otorisasi modul REPORTS:VIEW dan pemeriksaan role staf.
- Filter tanggal menggunakan batas hari WIB (Asia/Jakarta), maksimal tiga tahun.
- Ringkasan pemasukan, reversal pembatalan, arus kas bersih, pembayaran pending, dan pembayaran ditolak.
- Rekap per komponen SPP, BUILDING, PANGKAL; tren harian dan bulanan; aktivitas ledger terbaru.
- Pembayaran pending/ditolak tidak dihitung sebagai kas masuk. Nilai bersih dihitung dari ledger, termasuk reversal negatif.
- Jumlah pembayaran VERIFIED tanpa catatan ledger ditampilkan sebagai peringatan data historis, tanpa backfill otomatis.

## Akses
Halaman hanya untuk SUPER_ADMIN, ADMIN, dan PANITIA dengan izin modul REPORTS:VIEW. Tautan tersedia dari halaman master tarif `/admin/keuangan`.

## QA
- `npm run qa:finance:cashflow`
- `npm run test:all`
- Audit admin API: `npm run qa:auth-audit`

Tes yang disertakan merupakan pemeriksaan statis source. PostgreSQL runtime, typecheck, lint, production build, dan browser E2E tetap harus dijalankan di lingkungan staging setelah dependensi tersedia.

## Definisi angka
- Pemasukan: jumlah entri ledger bernilai positif dalam rentang waktu pencatatan ledger.
- Reversal: nilai absolut entri ledger negatif.
- Bersih: jumlah seluruh nilai ledger (positif dan negatif).
- Pending: total pembayaran berstatus PENDING_VERIFICATION berdasarkan `paidAt`, bukan kas masuk.
- Ditolak: nilai pembayaran REJECTED untuk transparansi operasional, bukan pemasukan.
- Legacy: jumlah pembayaran VERIFIED pada rentang `verifiedAt` yang belum memiliki event PAYMENT_VERIFIED.
