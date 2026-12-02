# BUILD 21 — Database Baseline Migration & Schema Reconciliation

## Temuan dari BUILD 20

Folder `prisma/migrations` sebelumnya hanya berisi migrasi tambahan BUILD 10, 11, 13, 15, dan 16. Beberapa migrasi tersebut melakukan `ALTER TABLE` atau membuat foreign key ke tabel inti seperti `User`, `Registration`, dan `Applicant`. Tidak ada baseline yang membangun seluruh skema dari database PostgreSQL kosong. Karena itu, `prisma migrate deploy` pada database kosong belum aman.

## Perubahan BUILD 21

- Menambahkan `scripts/db/create-baseline.mjs` untuk menghasilkan SQL baseline dari `prisma/schema.prisma` memakai Prisma CLI yang terkunci pada versi proyek.
- Mode preview adalah default. SQL dibuat di folder sementara sistem; file proyek dan database tidak diubah.
- Mode `--apply` mengarsipkan folder migrasi tambahan lama ke `docs/legacy-migrations/BUILD-20-incremental`, lalu memasang satu migrasi awal `20261117000000_initial_baseline`.
- `migration_lock.toml` dipertahankan.
- Menambahkan `npm run db:baseline:preview` dan `npm run db:baseline:apply`.
- Generator tidak membuka koneksi PostgreSQL, tidak menjalankan `migrate deploy`, dan tidak menyentuh data database.

## Prosedur yang direkomendasikan

1. Pastikan dependensi sudah terpasang (`npm ci`) dan versi Prisma sesuai `package-lock.json`.
2. Jalankan `npm run db:validate`.
3. Jalankan `npm run db:baseline:preview`, lalu buka file SQL sementara yang ditampilkan. Periksa tabel, enum, index, foreign key, default, dan tipe data.
4. **Hanya jika belum pernah ada deployment/database yang menggunakan migrasi lama**, jalankan `npm run db:baseline:apply`.
5. Periksa bahwa `prisma/migrations/20261117000000_initial_baseline/migration.sql` ada dan folder migrasi aktif hanya berisi baseline tersebut.
6. Jalankan `npm run db:validate` dan `npm run qa:db` dengan kredensial database PostgreSQL test yang kosong.
7. Uji `npm run db:deploy` hanya pada database test/staging kosong. Verifikasi tabel dan constraint di PostgreSQL, lalu jalankan smoke test aplikasi.

## Peringatan migrasi

- Jangan menjalankan `db:baseline:apply` pada proyek yang sudah pernah deploy atau pada database yang sudah memiliki riwayat `_prisma_migrations` tanpa rencana re-baseline terpisah.
- Mengganti folder migrasi aktif tidak mengubah riwayat migrasi database yang sudah ada. Database lama akan memerlukan prosedur rekonsiliasi/baseline khusus, bukan `migrate deploy` langsung.
- Jangan gunakan `migrate reset` pada database yang berisi data penting.
- Folder `docs/legacy-migrations` adalah arsip historis, bukan jalur migrasi aktif Prisma.
- SQL final baru benar-benar terbentuk saat generator dijalankan dengan Prisma CLI terpasang. BUILD 21 tidak menyertakan SQL hasil tebakan atau hasil yang belum diverifikasi.

## Status validasi paket

Pemeriksaan BUILD 21 mencakup tes statis generator, pemeriksaan konsistensi script, dan integritas ZIP. Prisma CLI, koneksi PostgreSQL, penerapan migrasi, TypeScript, lint, production build, R2, serta browser E2E belum dijalankan pada lingkungan ini.
