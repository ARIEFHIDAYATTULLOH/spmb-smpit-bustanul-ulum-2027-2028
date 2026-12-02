# BUILD 22 — Database Schema Integrity & Migration Validation

## Tujuan

BUILD 22 menambahkan audit statis agar struktur `prisma/schema.prisma`, deklarasi enum, dan folder migrasi aktif diperiksa sebelum baseline dibuat atau migrasi diterapkan. Audit ini tidak membuka koneksi database dan tidak mengubah file migrasi.

## Yang ditambahkan

- `scripts/qa/validate-schema-integrity.mjs`: membaca model dan enum dari Prisma schema, memeriksa duplikasi deklarasi/field, tipe field yang tidak dikenal, enum kosong/duplikat, provider migration lock, nama folder migrasi, dan keberadaan SQL migrasi.
- Mode `--baseline <path>` untuk memastikan SQL baseline yang dihasilkan Prisma mencakup setiap tabel model dan enum pada schema terkini.
- `npm run qa:schema` untuk audit schema dan folder migrasi.
- `npm run qa:baseline -- <path>` untuk audit cakupan SQL baseline hasil generator BUILD 21.
- Tes regresi untuk kondisi normal, SQL baseline yang hilang, dan baseline yang tidak lengkap.

## Hasil audit paket BUILD 22

- 32 model terdeteksi.
- 22 enum terdeteksi.
- 5 folder migrasi aktif ditemukan.
- Provider migration lock terdeteksi sebagai PostgreSQL.
- Audit statis schema: PASS.
- Tes otomatis kumulatif: 33/33 PASS.

## Temuan yang perlu ditindaklanjuti

1. Pada saat BUILD 22, migrasi BUILD 13 dan BUILD 15 memiliki timestamp prefix yang sama (`20261117000300`). BUILD 30 merapikan timestamp BUILD 15 menjadi `20261117000301_build15_notifications` sebelum deployment pertama. Jika nama lama pernah diterapkan pada database, jangan mengganti nama tanpa rekonsiliasi `_prisma_migrations`.
2. Paket sumber belum memiliki `package-lock.json`. Karena itu, `npm ci` belum dapat dijalankan pada paket ini. `npm install --package-lock-only` juga belum berhasil dibuat di lingkungan build karena metadata paket tidak tersedia di cache offline. Pada mesin pengembangan dengan akses registry, jalankan `npm install` untuk menghasilkan lockfile, lalu commit/sertakan lockfile tersebut sebelum menggunakan `npm ci` di pipeline.
3. Audit ini bersifat statis. Ia bukan pengganti `prisma validate`, generated SQL review, atau uji `prisma migrate deploy` pada database PostgreSQL kosong.

## Urutan validasi yang disarankan

1. Pada mesin dengan akses registry, jalankan `npm install` dan simpan `package-lock.json`.
2. Jalankan `npm run db:validate`.
3. Jalankan `npm run qa:schema`.
4. Jalankan `npm run db:baseline:preview` dari BUILD 21, tinjau SQL yang dihasilkan.
5. Jalankan `npm run qa:baseline -- <path-SQL-baseline>` untuk memastikan semua model dan enum tercakup.
6. Hanya sebelum deployment pertama, pertimbangkan `npm run db:baseline:apply` sesuai prosedur BUILD 21.
7. Uji `prisma migrate deploy` pada database PostgreSQL disposable yang benar-benar kosong. Jangan gunakan database produksi.

## Batasan validasi BUILD 22

Belum dijalankan: Prisma CLI validate/generate, typecheck, lint, Next.js production build, koneksi PostgreSQL, deployment migration, R2, maupun browser end-to-end.
