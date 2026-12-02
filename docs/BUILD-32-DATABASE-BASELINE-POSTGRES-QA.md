# BUILD 32 - Database Baseline Generation & PostgreSQL QA Setup

## Tujuan

BUILD 32 menambahkan pemeriksaan baseline SQL dan preflight konfigurasi database QA. Kedua utilitas bersifat read-only: tidak membuat database, tidak membuka koneksi jaringan, tidak menjalankan migrasi, dan tidak mengubah data.

## 1. Buat SQL baseline

Pastikan dependency terpasang dan Prisma CLI tersedia. Dari root proyek:

```powershell
npm run db:validate
npm run db:baseline:preview
```

Perintah preview menghasilkan SQL sementara dan menampilkan lokasi file. Salin file tersebut ke lokasi yang mudah diperiksa, misalnya `prisma/baseline-review.sql`, lalu jalankan:

```powershell
npm run qa:baseline:validate -- prisma/baseline-review.sql
```

Validator membandingkan setiap model dan enum pada `prisma/schema.prisma` dengan `CREATE TABLE` dan `CREATE TYPE` pada SQL. Periksa SQL secara manual sebelum menggunakannya. Jangan commit SQL hasil review jika masih ada model, enum, indeks, relasi, atau constraint yang tidak sesuai.

## 2. Siapkan database QA

Buat database PostgreSQL terpisah yang benar-benar disposable, dengan nama berakhiran `_test` atau `_qa`, misalnya `spmb_2027_test`. Jangan arahkan pengujian ke database produksi atau database berisi data asli.

Atur environment di PowerShell (gunakan kredensial milik sendiri; jangan masukkan secret ke Git):

```powershell
$env:DATABASE_URL = "postgresql://USER:PASSWORD@POOL_HOST:6543/spmb_2027_test?sslmode=require"
$env:DIRECT_URL = "postgresql://USER:PASSWORD@DIRECT_HOST:5432/spmb_2027_test?sslmode=require"
npm run qa:postgres:preflight
```

Preflight memeriksa format URL, provider, nama database, kecocokan nama database antara pooled/direct URL, dan menutupi kredensial pada output. Ia tidak menguji konektivitas jaringan.

## 3. Urutan pengujian PostgreSQL

Setelah baseline direview dan database QA kosong/disposable tersedia:

1. Pastikan baseline menjadi satu-satunya migrasi awal aktif sesuai prosedur BUILD 21. Jangan mengarsipkan migrasi lama jika proyek pernah di-deploy atau database memiliki `_prisma_migrations`.
2. Jalankan `npm run db:validate`.
3. Jalankan `npm run qa:db` untuk validasi schema dan status migrasi (read-only).
4. Jalankan `npm run db:deploy` hanya pada database QA kosong yang sudah dipastikan benar.
5. Jalankan `npm run qa:db:transactions` setelah mengatur `SPMB_QA_ALLOW_DATABASE_TESTS=1` dan memeriksa kembali nama database QA.
6. Jalankan `npm run test:all`, `npm run typecheck`, `npm run lint`, dan `npm run build`.

`db:deploy` menerapkan migrasi pada database yang dituju. Jangan menjalankannya sebelum memeriksa `DATABASE_URL` dan `DIRECT_URL`. Jangan pernah menggunakan database produksi untuk pengujian ini.

## Batasan hasil BUILD 32

- SQL baseline belum dihasilkan oleh lingkungan build ini karena Prisma CLI/dependensi belum terpasang di lingkungan tersebut.
- Tidak ada koneksi PostgreSQL yang dilakukan.
- Tidak ada migrasi yang diterapkan.
- Preflight PostgreSQL hanya memeriksa konfigurasi, bukan ketersediaan server.
- Typecheck, lint, production build, dan browser E2E tetap perlu dijalankan setelah `npm ci` di komputer yang memiliki akses npm registry.
