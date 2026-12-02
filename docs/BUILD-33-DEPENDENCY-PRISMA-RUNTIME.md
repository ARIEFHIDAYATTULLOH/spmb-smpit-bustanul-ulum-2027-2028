# BUILD 33 — Dependency Installation & Prisma Runtime Validation

## Tujuan

Menambahkan pemeriksaan runtime lokal setelah dependency dipasang, serta validasi schema dan pembuatan Prisma Client tanpa menghubungi database sungguhan.

## Urutan di komputer Windows

Jalankan dari root folder proyek di PowerShell:

```powershell
node --version
npm --version
npm run setup:lockfile
npm run setup:install
npm run setup:runtime
npm run setup:prisma
```

`setup:lockfile` memerlukan akses ke npm registry. Jangan membuat atau mengedit `package-lock.json` secara manual. Setelah lockfile terbentuk, simpan bersama source proyek.

## Pemeriksaan Prisma yang aman

`npm run setup:prisma` menjalankan `prisma validate` dan `prisma generate` melalui package scripts. Untuk kedua proses ini, script mengganti `DATABASE_URL` dan `DIRECT_URL` di proses anak dengan URL loopback validasi `127.0.0.1` dan nama database `spmb_validation_only`.

Kedua perintah Prisma tersebut memvalidasi file schema dan menghasilkan client; tidak ada koneksi PostgreSQL, migrasi, reset, atau perubahan data. URL database asli yang mungkin tersimpan pada environment shell tidak diteruskan ke proses tersebut.

## Jika pemeriksaan gagal

- `package-lock.json` tidak ada: jalankan `npm run setup:lockfile` dengan internet aktif.
- `npm ci` gagal: periksa versi Node/npm dan registry, lalu ulangi setelah memperbaiki penyebabnya.
- `prisma validate` gagal: perbaiki error schema yang ditampilkan, jangan membuat migration baru untuk menutupi error validasi.
- `prisma generate` gagal: periksa versi dependency Prisma dan generator di `schema.prisma`.

## Setelah BUILD 33

Lanjutkan ke validasi PostgreSQL QA hanya setelah lockfile, instalasi, `prisma validate`, dan `prisma generate` lulus. Gunakan database kosong dan disposable dengan akhiran `_test` atau `_qa`. Ikuti BUILD 21/32 untuk baseline dan migrasi. Jangan jalankan `db:deploy`, `migrate reset`, atau transaksi QA terhadap database produksi.

## Batasan hasil packaging

Lingkungan packaging tidak berhasil mengakses npm registry sehingga lockfile belum dibuat dan `node_modules` belum tersedia. Karena itu `prisma validate`, `prisma generate`, TypeScript, lint, production build, dan koneksi PostgreSQL belum dapat diklaim lulus di sini. Tes otomatis yang ditambahkan hanya menguji perilaku guard dan konfigurasi script.
