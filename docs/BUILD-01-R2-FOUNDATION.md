# BUILD 01-R2 — Fondasi Final dan Kesiapan Cloud

**Proyek:** SPMB SMP IT Bustanul Ulum 2027/2028  
**Baseline:** PRD v1.1  
**Tanggal:** 17 November 2026  
**Status:** Revisi skema dan dokumentasi disiapkan; validasi Prisma dan integrasi cloud belum dijalankan.

## Sasaran revisi

BUILD 01-R2 memperkuat fondasi BUILD 01-R1 untuk mendukung konfigurasi operasional, autentikasi, akses status pendaftar, dan persyaratan dokumen yang dapat diatur per tahun ajaran.

## Penambahan skema

- `DocumentRequirement`: daftar dokumen yang diminta per tahun ajaran, termasuk status wajib, batas ukuran, tipe MIME yang diizinkan, dan urutan tampilan.
- `UserSession`: sesi staf dengan token yang disimpan sebagai hash, masa berlaku, pencabutan, dan metadata perangkat.
- `PasswordResetToken`: token reset kata sandi dengan hash, masa berlaku, dan penanda penggunaan.
- `RegistrationAccessToken`: token akses terbatas untuk alur cek status pendaftaran tanpa mengekspos data pribadi hanya berdasarkan nomor pendaftaran.
- `SiteSetting`: pengaturan situs yang dapat dikelola administrator dan dicatat siapa pengubahnya.

## Ketentuan implementasi wajib

1. Token sesi, reset kata sandi, dan akses pendaftar dibuat secara kriptografis acak. Database hanya menyimpan hash token, bukan token mentah.
2. Token akses pendaftar harus berumur pendek, memiliki pembatasan percobaan, dan tidak dapat dipakai ulang jika alur mengharuskannya sekali pakai.
3. `DocumentRequirement.allowedMimeTypes` adalah allowlist. Server tetap harus memeriksa MIME dari isi file, ukuran, ekstensi, dan melakukan nama file acak. Jangan percaya `Content-Type` dari browser saja.
4. Semua file pendaftar disimpan privat. Unduhan memakai pemeriksaan otorisasi dan URL bertanda tangan berumur pendek bila provider mendukungnya.
5. `SiteSetting.value` tidak boleh digunakan untuk menyimpan password, secret key, token, atau data sensitif.
6. `User.role` wajib diperiksa di server untuk setiap operasi administratif. Menyembunyikan menu di frontend bukan otorisasi.
7. Pembatasan kuota, kesesuaian gelombang dengan tahun ajaran, status gelombang, dan batas nilai seleksi tetap harus dijalankan dalam transaksi/service layer.
8. Tambahkan SQL check constraints untuk nilai kuota dan skor pada migrasi yang ditinjau. Prisma schema saja belum mengekspresikan semua invariant lintas tabel.
9. Aktivasi tahun ajaran tunggal perlu dijamin dengan partial unique index PostgreSQL dalam migrasi SQL, bukan hanya validasi UI.
10. Jangan menjalankan `prisma migrate reset` terhadap database yang berisi data nyata.

## Catatan arsitektur cloud

Target deployment tetap Cloudflare Workers + Neon PostgreSQL + Cloudflare R2, dengan biaya target Rp0 selama tahun pertama jika batas paket gratis masih memadai. Cloudflare merekomendasikan vinext untuk proyek Next.js baru, tetapi vinext masih beta; proyek ini mempertahankan Next.js dan menguji OpenNext terlebih dahulu. Prisma 6.19 mendukung `engineType = "client"` dengan driver adapter; dependency `@prisma/adapter-neon` disiapkan untuk koneksi Neon pada runtime serverless. Kombinasi versi final tetap harus melewati proof-of-compatibility. Jangan menganggap kompatibilitas produksi hanya dari keberhasilan `next build` lokal.

## Status verifikasi

- [x] Skema R1 diaudit dan penambahan fondasi R2 disiapkan.
- [x] Model persyaratan dokumen ditambahkan.
- [x] Model sesi dan token reset kata sandi ditambahkan.
- [x] Model token akses status pendaftar ditambahkan.
- [x] Model pengaturan situs ditambahkan.
- [ ] `prisma format` dijalankan.
- [ ] `prisma validate` dijalankan.
- [ ] `prisma generate` dijalankan.
- [ ] Migrasi diuji pada PostgreSQL disposable.
- [ ] Uji integritas relasi dan batasan database dijalankan.
- [ ] Proof-of-compatibility deployment Cloudflare dijalankan.

**Kesimpulan:** R2 adalah revisi fondasi yang disiapkan, bukan pernyataan bahwa skema sudah tervalidasi atau aplikasi sudah siap dipasang.

## Database runtime integration

- Prisma Client is configured for the engine-less client runtime and the Neon adapter.
- `src/lib/db.ts` centralizes the Prisma client instance.
- `/api/health` performs a minimal `SELECT 1` check and returns `503` when the database is unavailable.
- This route is a connectivity probe, not a full readiness test for every application module.
