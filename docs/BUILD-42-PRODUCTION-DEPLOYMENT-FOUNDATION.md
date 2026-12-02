# BUILD 42 - Production Deployment Foundation

## Tujuan
Menyiapkan konfigurasi produksi SPMB SMP IT Bustanul Ulum. Dokumen ini menjelaskan target arsitektur saat ini. BUILD ini sendiri tidak melakukan deployment, membuat akun, membeli domain, menghubungi layanan cloud, atau menjalankan migrasi.

## Arsitektur layanan yang dipilih
- **Next.js hosting:** Cloudflare Workers melalui OpenNext.
- **Runtime database:** Neon PostgreSQL melalui Cloudflare Hyperdrive binding `HYPERDRIVE`.
- **Migrasi database:** gunakan `DIRECT_URL` dari lingkungan operator yang aman. Jangan menjalankan migrasi melalui koneksi runtime Hyperdrive.
- **Dokumen pendaftar:** Google Drive menggunakan OAuth. Folder Drive harus privat dan hanya diakses melalui endpoint aplikasi yang memeriksa sesi serta hak akses.
- **Repository:** GitHub private. Jangan commit `.env`, database dump, file upload, atau kredensial.
- **Object storage alternatif:** jangan menganggap R2 sebagai penyimpanan aktif produksi. Provider aktif pada konfigurasi saat ini adalah `GOOGLE_DRIVE`.

## Konfigurasi environment produksi
Gunakan `.env.example` sebagai daftar nama variabel. Buat secret secara lokal dan masukkan langsung ke dashboard atau secret store provider:
- `DATABASE_URL`: URL PostgreSQL pooled untuk proses yang memerlukan URL database langsung, sesuai konfigurasi aplikasi.
- `DIRECT_URL`: URL PostgreSQL direct untuk migrasi dan operasi administratif.
- `AUTH_SECRET`: random secret minimal 32 karakter.
- `PASSWORD_PEPPER`: random secret berbeda, minimal 32 karakter.
- `NEXT_PUBLIC_APP_URL`: URL kanonis HTTPS.
- `SPMB_STORAGE_PROVIDER`: harus `GOOGLE_DRIVE`.
- `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, `GOOGLE_DRIVE_REFRESH_TOKEN`, `GOOGLE_DRIVE_FOLDER_ID`: kredensial OAuth dan folder privat Google Drive.

Jangan pernah mengirim secret/password/token ke chat, tiket, atau repository. Jangan gunakan data pendaftar nyata selama QA.

## Google OAuth dan masa berlaku token
Sebelum go-live, pastikan OAuth consent screen dan status publishing Google Cloud sesuai penggunaan produksi. Jika aplikasi OAuth masih berstatus External / Testing, refresh token dapat memiliki masa berlaku terbatas. Verifikasi status aplikasi dan kebijakan Google terkini pada Google Cloud Console sebelum mengandalkan token untuk operasi sekolah jangka panjang. Jangan menaruh refresh token di source code atau variabel `NEXT_PUBLIC_*`.

## Pemeriksaan offline
```powershell
npm run deploy:preflight
```
Pemeriksaan membaca environment yang sedang tersedia dan hanya memvalidasi format. Ia tidak melakukan koneksi jaringan, tidak memverifikasi kredensial, dan tidak menjalankan migrasi.

## Database dan migrasi
- Pertahankan seluruh direktori migrasi yang sudah direview dan tercatat di `prisma/migrations`.
- Jalankan migrasi hanya setelah backup dan review SQL, dengan `DIRECT_URL` yang mengarah ke database target.
- QA harus memakai database terpisah dan data dummy. Jangan menjalankan reset atau migration apply ke database produksi selama pemeriksaan QA.
- Pastikan backup dan prosedur restore telah diuji sebelum perubahan produksi.

## Urutan deployment yang wajib
1. Selesaikan `npm ci`, Prisma validate/generate, TypeScript, ESLint, production build di Windows.
2. Pastikan database QA terpisah dan seluruh migrasi yang ada diterapkan secara terkontrol ke QA.
3. Jalankan test browser, alur pendaftaran, pembayaran, seleksi, unggah dokumen, backup/restore, dan pemeriksaan otorisasi.
4. Audit keamanan aplikasi, object-level authorization, file upload, rate limits, session revocation, log redaction, dan kebijakan privasi.
5. Buat repository GitHub private, push source tanpa secret.
6. Konfigurasikan Cloudflare Worker, OpenNext, binding Hyperdrive, dan seluruh secret produksi. Pastikan Hyperdrive mengarah ke Neon database produksi yang benar.
7. Konfigurasikan Google OAuth untuk penggunaan produksi dan pastikan folder Drive privat. Uji upload, download, dan kontrol akses dengan akun uji.
8. Terapkan migrasi ke production hanya setelah persetujuan sekolah, backup, dan prosedur rollback siap.
9. Hubungkan domain, verifikasi DNS, HTTPS, redirect, health endpoint, dan smoke test publik.
10. Jalankan uji penerimaan dengan data dummy. Baru setelah disetujui, buka pendaftaran nyata.

## Kriteria sebelum go-live
- `npm ci`, Prisma validate/generate, `test:complete`, `qa:schema`, `qa:auth-audit`, TypeScript, ESLint, dan production build lulus.
- Database QA dan seluruh migrasi lulus uji; workflow E2E lulus.
- Backup dan restore telah diuji.
- Cloudflare Worker dan Hyperdrive mengarah ke resource produksi yang benar.
- Google Drive privat, OAuth produksi stabil, dan dokumen tidak dapat diakses tanpa otorisasi.
- Login, session expiry/revocation, rate limit, permission per modul, CSRF/origin checks, serta object-level access diuji runtime.
- Domain HTTPS dan health endpoint lulus.
- Kepala sekolah/pengelola menyetujui data, biaya, kebijakan privasi, dan tanggal pembukaan.

## Batasan
Lolosnya preflight dan build lokal tidak membuktikan keberhasilan deployment, validitas kredensial, keamanan runtime, ketersediaan domain, atau kesiapan operasional. Semua itu memerlukan akun dan konfigurasi milik sekolah serta pengujian staging/produksi.
