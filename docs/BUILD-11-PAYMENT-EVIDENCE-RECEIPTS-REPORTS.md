# BUILD 11 — Bukti Pembayaran, Kuitansi, dan Laporan Keuangan

## Cakupan
1. Upload bukti pembayaran privat ke Cloudflare R2 (PDF/JPG/PNG, maksimal 5 MB).
2. Bukti hanya dapat diunggah untuk transaksi berstatus `PENDING_VERIFICATION`.
3. Akses bukti melalui endpoint terautentikasi; file tidak dipublikasikan melalui URL bucket.
4. Kuitansi PDF bernomor unik diterbitkan setelah transaksi berstatus `VERIFIED`.
5. Rincian tagihan PDF untuk fee assessment yang sudah diterbitkan.
6. Riwayat transaksi menampilkan bukti, nomor kuitansi, dan tautan kuitansi.
7. Laporan penerimaan berdasarkan rentang tanggal pembayaran, komponen, dan status.
8. Cetak laporan menggunakan fungsi cetak browser.
9. Koreksi/pembatalan transaksi terverifikasi menggunakan status `VOIDED`, alasan wajib, petugas, waktu, dan audit log. Periode SPP transaksi yang dibatalkan dilepas agar dapat dicatat ulang.

## Aturan keamanan dan akuntansi
- Bukti pembayaran disimpan pada bucket privat; hanya staf berwenang yang dapat mengambilnya.
- Upload menerima PDF, JPEG, dan PNG dengan batas 5 MB.
- Kuitansi hanya tersedia untuk transaksi `VERIFIED`.
- Transaksi yang dikoreksi tidak dihapus secara fisik. Status, alasan, waktu, dan pelaku koreksi dipertahankan.
- Koreksi transaksi menghapus alokasi periode SPP terkait agar periode dapat dicatat ulang; data transaksi dan audit tetap ada.
- Laporan memisahkan VERIFIED, PENDING_VERIFICATION, REJECTED, dan VOIDED. Hanya VERIFIED dihitung sebagai penerimaan terverifikasi.
- Tagihan PDF menampilkan tarif, potongan khusus, potensi diskon pelunasan, dan pangkal tanpa potongan.
- Potongan khusus dan diskon pelunasan tetap hanya berlaku untuk SPP dan bangunan. Pangkal tidak dipotong.

## Konfigurasi
Pastikan variabel R2 pada `.env` sudah diisi:
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`
- `R2_ENDPOINT` (opsional, jika endpoint khusus)

Tambahkan dependensi dengan `npm install`, lalu jalankan:
- `npm run db:format`
- `npm run db:validate`
- `npm run db:deploy`
- `npm run db:generate`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Batasan yang diketahui
- PDF kuitansi dan tagihan dibuat server-side menggunakan PDFKit.
- Upload bukti hanya dilakukan oleh petugas melalui panel admin. Belum ada portal unggah bukti mandiri untuk wali murid.
- Laporan memakai tanggal `paidAt`, bukan tanggal verifikasi.
- Cetak laporan menghasilkan print view browser; ekspor Excel/CSV belum termasuk.
- Koreksi hanya tersedia untuk administrator terhadap transaksi VERIFIED. Proses refund tunai/bank tidak dilakukan otomatis.
- Diskon pelunasan pada BUILD 10/11 masih dihitung sebagai potensi kelayakan. Pencatatan kredit diskon sebagai transaksi/penyesuaian tagihan otomatis belum diaktifkan, sehingga tidak boleh dianggap sudah diterapkan hanya karena syarat lunas terpenuhi.
- Validasi runtime, migrasi PostgreSQL, typecheck, lint, production build, dan pengujian integrasi belum dijalankan dalam lingkungan ini.
