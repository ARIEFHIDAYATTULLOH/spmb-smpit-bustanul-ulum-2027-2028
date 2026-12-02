# BUILD 31 — Dependency Lockfile & Environment Setup

## Tujuan
Menyiapkan cara yang konsisten untuk menghasilkan lockfile npm dan memasang dependensi di komputer kantor. BUILD ini sengaja tidak menyertakan lockfile hasil tebakan: lockfile harus dihasilkan oleh npm dari registry yang benar agar seluruh versi transitif dan integrity hash valid.

## Perubahan
- Menetapkan Node.js `>=22` dan npm `>=10` pada `package.json`.
- Menambahkan `scripts/setup/dependencies.mjs` dengan mode `check`, `lockfile`, dan `install`.
- `lockfile` menjalankan `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`, memeriksa identitas lockfile, dan gagal dengan jelas bila registry tidak dapat diakses.
- `install` hanya menjalankan `npm ci` jika lockfile ada dan identitasnya cocok dengan `package.json`.
- Menambahkan pemeriksaan environment lokal tanpa mencetak nilai rahasia.
- Menambahkan enam tes statis BUILD 31.

## Langkah di komputer kantor (PowerShell)
1. Pasang Node.js 22 LTS atau lebih baru dan npm 10 atau lebih baru.
2. Buka PowerShell di folder root proyek hasil ekstrak BUILD 31.
3. Jalankan `npm run setup:check`.
4. Pastikan komputer memiliki akses internet ke npm registry, lalu jalankan `npm run setup:lockfile`.
5. Periksa `package-lock.json` yang dihasilkan. Simpan file tersebut bersama source proyek dan jangan mengubah versi dependency tanpa memperbarui lockfile.
6. Jalankan `npm run setup:install` untuk instalasi reproducible melalui `npm ci`.
7. Salin `.env.example` menjadi `.env`, isi konfigurasi lokal, lalu jalankan `npm run setup:env`.
8. Jalankan `npm run qa:preinstall`, `npm run db:validate`, `npm run db:generate`, dan `npm run test:all`.

## Status ketika BUILD 31 disusun
- Lingkungan build memiliki Node.js 22.16.0 dan npm 10.9.2.
- Pembuatan lockfile dicoba, tetapi npm registry tidak merespons sampai batas waktu. Oleh sebab itu `package-lock.json` belum disertakan. Ini bukan PASS dan `npm ci` belum dapat dilakukan.
- Tidak ada file `.env` atau kredensial rahasia yang dibuat atau disertakan.
- Tidak ada database yang dihubungi, migrasi dijalankan, atau nilai secret yang dicetak.
- Tes statis BUILD 31 memeriksa konfigurasi dan perilaku skrip, bukan keberhasilan download dependency.

## Batasan
Jangan menyalin lockfile dari proyek lain. Jangan mengisi `.env` dengan kredensial produksi untuk pengujian lokal. Gunakan database PostgreSQL khusus QA dan data dummy. Lockfile yang dihasilkan di komputer kantor perlu disimpan sebagai bagian source proyek agar instalasi berikutnya dapat menggunakan `npm ci`.
