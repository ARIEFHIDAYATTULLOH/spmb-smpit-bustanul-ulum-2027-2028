# BUILD 17 — Keamanan, Audit, dan System Hardening

## Cakupan
- Middleware API menolak request mutasi browser yang memiliki `Sec-Fetch-Site: cross-site` dan memvalidasi `Origin` jika header tersebut tersedia.
- Header keamanan global: Content-Security-Policy, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, serta HSTS pada production.
- Sesi staf memiliki batas maksimum 8 jam dan batas idle 30 menit. `lastSeenAt` disentuh paling sering setiap 5 menit untuk mengurangi penulisan database.
- Login gagal menggunakan pesan generik agar tidak membocorkan apakah email terdaftar atau akun nonaktif. Throttling login yang sudah ada tetap digunakan.
- Halaman `/admin/keamanan` menampilkan hingga 100 sesi aktif dan memungkinkan Super Administrator mencabut sesi lain. Sesi yang sedang dipakai tidak dapat dicabut dari halaman ini.
- Pencabutan sesi oleh administrator dicatat di AuditLog.

## Konfigurasi dan dampak
- Tidak ada dependensi baru dan tidak ada perubahan Prisma schema/migration.
- CSP mengizinkan inline script/style yang dibutuhkan runtime Next.js. Evaluasi CSP perlu dilakukan pada staging karena integrasi pihak ketiga dapat memerlukan allowlist tambahan.
- Middleware hanya memblokir request yang terdeteksi lintas situs. Klien non-browser tanpa header Origin/Fetch Metadata tetap kompatibel; autentikasi dan otorisasi server tetap wajib.
- `ADMIN` masih mengikuti kebijakan bypass permission yang sudah ada di `hasModulePermission`; perubahan role policy menyeluruh tidak dilakukan dalam build ini.

## Batasan yang belum diselesaikan
- Belum ada MFA/TOTP, passkey, email alert login baru, geolokasi/IP reputation, atau rotasi password wajib.
- AuditLog masih merupakan catatan aplikasi, bukan storage immutable/WORM. Penguatan DB privilege dan retention perlu ditangani pada deployment.
- Rate limit login masih berbasis PostgreSQL LoginAttempt, bukan edge/WAF distributed rate limiting.
- Pengujian browser, penetration test, CSP report review, PostgreSQL, Prisma, typecheck, lint, dan production build harus dijalankan di lingkungan staging sebelum data nyata digunakan.

## Pemeriksaan awal
- Pemeriksaan statis terhadap middleware, konfigurasi header, idle timeout, generic login response, dan API sesi.
- Pemeriksaan integritas ZIP.
