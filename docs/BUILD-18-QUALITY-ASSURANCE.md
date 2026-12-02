# BUILD 18 — Quality Assurance Foundation

## Tujuan
Menyediakan pengujian otomatis awal dan audit statis untuk menjaga konsistensi proyek SPMB SMP IT Bustanul Ulum sebelum instalasi dan pengujian end-to-end.

## Yang ditambahkan
- `tests/qa/project-integrity.test.mjs`: tes Node.js bawaan untuk struktur Prisma, migration, rute API inti, validasi pendaftaran, aturan diskon, status kelayakan diskon pelunasan, keamanan sesi, middleware lintas situs, helper izin modul, dan variabel lingkungan.
- `scripts/qa/audit-api-auth.mjs`: pemindaian statis rute API admin untuk mendeteksi apakah source memuat penanda pemeriksaan autentikasi/otorisasi.
- Script `npm run test:static` dan `npm run qa:auth-audit`.

## Cara menjalankan
```bash
npm run test:static
npm run qa:auth-audit
```

Kedua perintah di atas tidak memerlukan koneksi PostgreSQL. Namun Node.js harus tersedia. Tes ini memeriksa source dan struktur, bukan menjalankan aplikasi.

## Batasan dan status
- Tes PostgreSQL/Prisma, migrasi, transaksi, R2 upload/download, browser, alur UI, dan WhatsApp belum dijalankan.
- Audit autentikasi hanya memeriksa penanda source. Hasilnya bukan bukti bahwa setiap endpoint aman.
- Sebagian endpoint BUILD terdahulu masih perlu audit manual dan integrasi otorisasi per modul. Jangan menganggap seluruh izin modul sudah ditegakkan hanya karena helper tersedia.
- `npm run typecheck`, `npm run lint`, dan `npm run build` tetap harus dijalankan setelah dependensi terpasang.

## Matriks QA
| Area | Pemeriksaan BUILD 18 | Status |
|---|---|---|
| Struktur schema dan migration | Static test | Dapat dijalankan lokal |
| Validasi pendaftaran | Static invariant | Dapat dijalankan lokal |
| Aturan tarif dan diskon | Static invariant | Dapat dijalankan lokal |
| Sesi dan middleware | Static invariant | Dapat dijalankan lokal |
| Otorisasi semua endpoint | Source audit awal | Perlu tindak lanjut |
| Database dan transaksi | Integration test | Belum dijalankan |
| R2 dan file privat | Integration test | Belum dijalankan |
| Browser dan alur pengguna | E2E test | Belum dijalankan |

## Catatan migrasi
BUILD 18 tidak mengubah Prisma schema dan tidak menambahkan migration database.
