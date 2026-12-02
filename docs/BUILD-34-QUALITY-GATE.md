# BUILD 34 — TypeScript, ESLint & Production Build Quality Gate

## Tujuan
Menyediakan quality gate lokal yang menjalankan TypeScript typecheck, ESLint, dan Next.js production build secara terkontrol setelah dependensi dipasang.

## Prasyarat
1. Node.js >= 22 dan npm >= 10.
2. `package-lock.json` valid dan sesuai dengan `package.json`.
3. Dependensi sudah terpasang melalui `npm ci` (`npm run setup:install`).

## Perintah

```powershell
npm run qa:typecheck
npm run qa:lint
npm run qa:build
```

Jalankan seluruh tahap berurutan:

```powershell
npm run qa:quality
```

Quality gate berhenti jika lockfile atau `node_modules` tidak tersedia. Skrip tidak menjalankan instalasi otomatis, tidak menghubungi npm registry, dan tidak melakukan migrasi database. Saat production build memanggil Prisma generate, skrip mengganti `DATABASE_URL` dan `DIRECT_URL` dengan URL loopback validasi sehingga kredensial database pengguna tidak diteruskan ke proses tersebut.

## Interpretasi hasil
- `QUALITY_GATE_PASS`: seluruh tahap yang dipilih selesai dengan exit code 0.
- `QUALITY_GATE_NOT_RUN`: prasyarat belum lengkap; bukan berarti kode lulus.
- `QUALITY_GATE_FAIL`: salah satu tahap gagal dan perlu diperbaiki.

## Batasan
Quality gate ini tidak menggantikan Prisma migration validation, PostgreSQL integration/concurrency testing, R2 upload/download testing, browser E2E, penetration testing, atau backup/restore drill. Production build belum berarti sistem siap menerima pendaftaran resmi.
