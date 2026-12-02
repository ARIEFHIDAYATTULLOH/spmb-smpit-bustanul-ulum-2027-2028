# BUILD 29 — System Integration & Workflow Completion

## Tujuan
Menyediakan satu ringkasan lintas modul untuk memantau alur pendaftaran calon murid sampai daftar ulang, serta mendeteksi anomali operasional yang dapat dihitung dengan aman dari database.

## Perubahan
- `GET /api/admin/workflow/overview` mengagregasi enam tahap: pendaftaran, verifikasi dokumen, seleksi, pengumuman, keuangan, dan daftar ulang.
- Endpoint dibatasi oleh izin `DASHBOARD:VIEW` dan peran staf yang diizinkan.
- Tahun pelajaran aktif dipilih secara default; `academicYearId` yang tidak dikenal ditolak.
- Pemeriksaan ringkas menandai dokumen tertunda/perlu perbaikan, keputusan belum dipublikasikan, calon diterima tanpa record daftar ulang, data orang tua/wali yang kosong, komponen seleksi belum dikonfigurasi, serta pembayaran verified/voided yang tidak memiliki entri ledger pasangannya.
- Dashboard menampilkan jumlah agregat dan tautan ke modul terkait. Tidak ada nama, NIK, NISN, nomor telepon, atau detail pembayaran per individu pada endpoint ini.
- Endpoint read-only dan menggunakan `Cache-Control: no-store`.

## Cara uji
```bash
npm run qa:workflow
npm run test:all
npm run qa:auth-audit
```

Setelah environment QA tersedia, lanjutkan dengan Prisma validation, migration status, PostgreSQL integration, typecheck, lint, production build, dan browser E2E. Pemeriksaan statis tidak membuktikan query runtime atau integritas database.

## Batasan
- `scoreCompletion` merupakan rasio agregat antara skor yang sudah dievaluasi dan perkiraan slot skor (pendaftar yang memenuhi syarat × komponen aktif). Nilai ini indikator operasional, bukan penetapan kelulusan.
- Pemeriksaan tidak mengubah status, membuat record daftar ulang, melakukan backfill ledger, atau mengirim notifikasi.
- Belum menggantikan rekonsiliasi mendalam BUILD 25 dan pengujian PostgreSQL transaksi BUILD 23–24.
