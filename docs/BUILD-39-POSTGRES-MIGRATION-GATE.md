# BUILD 39 — PostgreSQL QA Migration Gate

## Tujuan
Menyiapkan gerbang migrasi PostgreSQL yang membedakan pemeriksaan konfigurasi dari eksekusi migrasi. Default mode hanya memeriksa URL dan nama database, tanpa membuka koneksi.

## Pemeriksaan read-only
Atur `DATABASE_URL` dan `DIRECT_URL` ke database QA yang sama dengan nama berakhiran `_test` atau `_qa`, lalu jalankan:

```powershell
npm run qa:postgres:migration-gate
```

Mode default tidak menjalankan Prisma, tidak membuat tabel, dan tidak mengubah database.

## Eksekusi migrasi QA
Hanya setelah dependensi terpasang, baseline awal tersedia dan telah ditinjau, serta target benar-benar database disposable:

```powershell
$env:SPMB_QA_ALLOW_MIGRATIONS = "1"
npm run qa:postgres:migration-gate -- --execute
```

Mode execute mensyaratkan semua hal berikut:
- `DATABASE_URL` dan `DIRECT_URL` menunjuk nama database QA yang sama.
- Nama database memiliki penanda `_test` atau `_qa` dan tidak tampak seperti produksi.
- `SPMB_QA_ALLOW_MIGRATIONS=1` dan argumen `--execute` diberikan eksplisit.
- Prisma CLI tersedia secara lokal di `node_modules`.
- Initial baseline migration tersedia di `prisma/migrations/20261117000000_initial_baseline/migration.sql`.
- Baseline lolos pemeriksaan cakupan model dan enum.

Gate hanya menjalankan `prisma migrate deploy` pada target yang telah diperiksa. Gate tidak membuat database, tidak melakukan backup, dan tidak menjamin pemulihan otomatis. Gunakan database QA disposable yang dapat dibuat ulang. Jangan pernah mengarahkan perintah ini ke database produksi.

## Status BUILD 39 di lingkungan pembuatan paket
Pengujian statis dan skenario penolakan dijalankan tanpa PostgreSQL. Prisma CLI, baseline awal, dan kredensial PostgreSQL belum tersedia di lingkungan ini, sehingga migrasi sungguhan tidak dijalankan dan tidak diklaim lulus.
