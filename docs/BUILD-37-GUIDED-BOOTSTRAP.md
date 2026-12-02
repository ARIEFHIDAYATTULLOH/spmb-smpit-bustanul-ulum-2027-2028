# BUILD 37 - Guided Dependency Bootstrap

## Tujuan
Menyediakan satu alur persiapan komputer yang dapat diulang dan berhenti dengan aman ketika dependency atau jaringan belum siap.

## Perintah

```bash
npm run setup:doctor
npm run setup:bootstrap
```

`setup:doctor` hanya membaca kondisi lokal: versi Node.js/npm, lockfile, folder `node_modules`, dan Prisma CLI. Perintah ini tidak menghubungi jaringan dan tidak mengubah file.

`setup:bootstrap` menjalankan urutan berikut:
1. Memeriksa Node.js >=22 dan npm >=10.
2. Membuat `package-lock.json` melalui npm jika lockfile valid belum tersedia.
3. Memvalidasi identitas dan daftar dependency pada lockfile.
4. Menjalankan `npm ci`.
5. Menjalankan `prisma validate` dan `prisma generate` dengan URL validasi loopback.
6. Membuat preview SQL baseline melalui generator yang ada.

## Batas keselamatan
- Tidak menjalankan `prisma migrate deploy`, `db:deploy`, atau koneksi PostgreSQL.
- Tidak menjalankan mode `--apply` pada generator baseline.
- Tidak memakai `npx` untuk mengunduh Prisma CLI secara diam-diam.
- Bila registry npm tidak dapat dijangkau, proses berhenti dan meminta pemeriksaan DNS, proxy, atau registry.
- Preview baseline tetap perlu ditinjau sebelum keputusan instalasi migrasi.

## Catatan lingkungan BUILD 37
Lingkungan build menggunakan Node.js v22.16.0 dan npm 10.9.2. Pemeriksaan `npm ping` gagal dengan `EAI_AGAIN` saat mengakses `registry.npmjs.org`, sehingga lockfile dan instalasi dependency belum dapat dibuat di lingkungan ini. Karena itu Prisma CLI validation/generation dan baseline preview belum dijalankan. Tidak ada hasil runtime yang diklaim lulus.
