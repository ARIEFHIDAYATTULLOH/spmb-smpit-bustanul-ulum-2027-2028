# BUILD 12 — Dashboard Statistik dan Laporan SPMB

## Cakupan
- Dashboard statistik berbasis data PostgreSQL, bukan angka statis.
- Filter tahun pelajaran, gelombang, dan rentang tanggal.
- KPI total pendaftar, kuota, siswa diterima, dan penerimaan terverifikasi.
- Ringkasan status pendaftaran.
- Ringkasan hasil seleksi: diterima, daftar tunggu, tidak diterima, belum diputuskan.
- Jumlah hasil diterima yang sudah dipublikasikan.
- Pendaftar per gelombang beserta kuota.
- Tren pendaftaran per bulan.
- Status dokumen pendaftar.
- Rekap penerimaan SPP, bangunan, dan pangkal menurut status transaksi.
- Daftar pendaftar terbaru dan pembayaran terbaru.
- Ekspor Excel dengan sheet Ringkasan, Pendaftaran, dan Pembayaran.
- Ekspor PDF berisi ringkasan pendaftaran dan penerimaan keuangan.

## Akses
Dashboard dan endpoint statistik/ekspor tersedia bagi SUPER_ADMIN, ADMIN, PANITIA, dan VERIFIKATOR. Semua endpoint memeriksa sesi staf di server.

## Definisi perhitungan
- Total pendaftar mengikuti filter tahun, gelombang, dan tanggal `submittedAt`.
- Tren bulanan dihitung dari `submittedAt`.
- Dokumen dihitung berdasarkan status dokumen yang terkait dengan pendaftaran terfilter.
- Hasil seleksi dihitung dari `SelectionResult`.
- Penerimaan hanya menghitung transaksi berstatus `VERIFIED`; status menunggu, ditolak, dan dikoreksi ditampilkan terpisah.
- Filter tanggal memakai zona waktu WIB (UTC+7).
- Kuota yang belum ditentukan ditampilkan sebagai “Belum ditetapkan”, bukan nol.

## File utama
- `src/app/admin/dashboard/analytics.tsx`
- `src/app/api/admin/dashboard/route.ts`
- `src/app/api/admin/dashboard/export/xlsx/route.ts`
- `src/app/api/admin/dashboard/export/pdf/route.ts`

## Dependensi
- `exceljs` untuk ekspor Excel.
- `pdfkit` sudah ditambahkan pada BUILD 11 untuk ekspor PDF.

## Validasi
Source assertions dan pemeriksaan parser/sintaks dilakukan. Instalasi dependensi, Prisma validation, typecheck penuh, lint, production build, pengujian database, dan browser E2E belum dilakukan di lingkungan ini. Hasil dashboard baru dapat diverifikasi terhadap data nyata setelah koneksi PostgreSQL dan migrasi BUILD 01–11 tersedia.
