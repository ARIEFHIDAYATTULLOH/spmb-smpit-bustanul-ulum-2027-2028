# BUILD 19 — Integrasi Hak Akses dan Security Regression

## Perubahan
- Seluruh 32 file route API admin kini memanggil `authorizeApiModule` sebelum memproses request.
- Pemetaan modul: Dashboard, Registration, Verification, Selection, Results, Reregistration, Finance, Reports, Users, Tasks, Audit Log.
- Tingkat minimum ditetapkan per HTTP method dan dampak operasi: VIEW, EDIT, APPROVE, MANAGE.
- Hanya SUPER_ADMIN yang memperoleh bypass implisit. ADMIN, VERIFIKATOR, dan PANITIA harus memiliki baris `StaffModulePermission` eksplisit.
- Guard API mengembalikan JSON 401 untuk sesi tidak valid dan 403 untuk izin tidak cukup, dengan `Cache-Control: no-store`.
- Audit source QA diperketat agar mencari `authorizeApiModule`, bukan sekadar penanda autentikasi.

## Operasional penting
Sebelum staf non-Super-Admin digunakan, Super Admin wajib membuka Manajemen Pengguna dan memberikan izin modul yang diperlukan. Akun ADMIN yang sebelumnya mengandalkan bypass peran tidak lagi otomatis memiliki semua akses. Ini disengaja untuk menerapkan prinsip least privilege.

## Batasan
- Ini adalah otorisasi tingkat modul. Pemeriksaan kepemilikan/akses tingkat objek (misalnya petugas hanya melihat pendaftar yang ditugaskan kepadanya) tetap perlu aturan terpisah jika kebijakan operasional menghendakinya.
- Pemeriksaan source statis tidak menggantikan pengujian runtime dengan role dan permission berbeda.
- Route handler yang melakukan redirect berbasis role lama dapat tetap membatasi akses lebih lanjut; module guard tidak memperluas hak role.
- Belum menjalankan PostgreSQL integration, full typecheck, lint, production build, maupun browser E2E pada lingkungan ini.

## QA
- `npm run test:static`
- `npm run qa:auth-audit`
- `npm run typecheck`
- `npm run db:validate`
- `npm run build`

Dua perintah terakhir membutuhkan dependensi dan environment database yang valid.
