# BUILD 30 — Final Integration & Pre-Installation Readiness

## Tujuan
Menutup tahap pembangunan kumulatif dan menyediakan preflight yang dapat dijalankan sebelum aplikasi dipasang di komputer kantor. BUILD 30 tidak menyatakan aplikasi siap produksi. JANGAN digunakan untuk pendaftaran resmi sebelum seluruh gerbang operasional lulus. Audit ini memisahkan kelengkapan source dari validasi runtime yang harus dilakukan pada komputer dengan akses npm registry dan PostgreSQL QA.

## Perubahan
- Merapikan timestamp migrasi notifikasi BUILD 15 dari `20261117000300_build15_notifications` menjadi `20261117000301_build15_notifications`. Ini dilakukan sebelum migrasi pertama diterapkan. Jika nama lama pernah diterapkan pada database mana pun, jangan mengganti nama di database tersebut tanpa rekonsiliasi `_prisma_migrations`.
- Menambahkan `scripts/qa/preinstall-readiness.mjs` dan perintah `npm run qa:preinstall`.
- Audit memeriksa versi Node, file wajib, penamaan dan timestamp migrasi, migration provider, inventaris schema, package scripts, lockfile, baseline, dan konfigurasi environment.
- Mode default hanya melaporkan warning dan tidak menghubungi atau mengubah database. Mode `--strict` mengembalikan exit code gagal jika masih ada warning.
- Memperbarui README dan BUILD-LOG untuk prosedur instalasi serta status validasi.

## Cara menjalankan di komputer kantor
1. Ekstrak paket kumulatif ke folder proyek baru. Simpan paket sebelumnya sebagai arsip.
2. Pasang Node.js 22 LTS atau versi kompatibel yang lebih baru dan PostgreSQL 15+.
3. Pastikan `package-lock.json` sudah dibuat dan disertakan. Pada komputer dengan akses registry, jalankan `npm install --package-lock-only`, tinjau perubahan lockfile, lalu simpan bersama source. Setelah itu gunakan `npm ci` untuk instalasi yang reproducible.
4. Jalankan `npm run qa:preinstall` untuk preflight source. Jalankan `npm run qa:preinstall -- --strict` setelah semua warning ditangani.
5. Buat database kosong khusus QA, bukan database produksi. Konfigurasikan `DATABASE_URL` dan `DIRECT_URL` lokal.
6. Jalankan `npm run db:validate`, `npm run db:baseline:preview`, periksa SQL baseline, lalu ikuti prosedur aman pada `docs/BUILD-21-DATABASE-BASELINE.md`. Uji `prisma migrate deploy` hanya pada database QA kosong terlebih dahulu.
7. Jalankan `npm run db:generate`, `npm run test:all`, `npm run qa:db`, `npm run qa:db:transactions`, `npm run typecheck`, `npm run lint`, dan `npm run build`.
8. Jalankan aplikasi pada staging lokal, lakukan smoke test HTTP dan browser E2E untuk seluruh alur pendaftaran hingga daftar ulang.
9. Uji backup dan restore PostgreSQL serta backup object storage R2. Gunakan data dummy selama QA.

## Status saat paket disusun
- BUILD 29 cumulative static tests: 74/74 PASS sebelum perubahan BUILD 30.
- BUILD 30 menambah 4 tes pre-install readiness.
- Pemeriksaan source tidak membuktikan koneksi PostgreSQL, validitas query runtime, keamanan browser, atau keberhasilan deployment.
- `package-lock.json` belum tersedia pada paket ini; `npm ci` belum dapat dijalankan sampai lockfile dibuat dan dikomit.
- Baseline SQL belum dihasilkan; generator BUILD 21 memerlukan Prisma CLI yang terpasang.
- Tidak ada migrasi database yang dijalankan oleh BUILD 30.

## Gerbang sebelum operasional
Aplikasi hanya boleh dipertimbangkan untuk pendaftaran resmi setelah Prisma validate/generate, migrasi pada QA, test suite, typecheck, lint, production build, seluruh browser E2E, pemeriksaan hak akses, backup/restore, serta verifikasi konfigurasi domain/HTTPS/R2 berhasil. Jangan gunakan data calon murid asli pada pengujian.
