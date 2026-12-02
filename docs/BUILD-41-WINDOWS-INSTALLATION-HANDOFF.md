# BUILD 41 — Windows Installation Test Handoff

BUILD 41 adalah paket serah-terima untuk memulai instalasi uji lokal di Windows. Ini bukan persetujuan untuk penggunaan operasional atau produksi.

## 1. Lingkungan yang diperlukan

- Windows 10/11 64-bit.
- Node.js 22 LTS atau lebih baru.
- npm 10 atau lebih baru.
- Akses internet ke npm registry untuk membuat lockfile dan memasang dependency.
- PostgreSQL 15+ hanya diperlukan pada tahap integrasi database QA, bukan saat pemeriksaan source awal.
- PowerShell 5.1 atau PowerShell 7.

## 2. Ekstrak dan buka proyek

Ekstrak ZIP BUILD 41 ke folder lokal, misalnya `E:\SPMB\spmb-smpit-bustanul-ulum-BUILD-41-WORK`. Buka PowerShell di folder tersebut. Jangan mengekstrak di dalam folder proyek BUILD sebelumnya.

## 3. Pemeriksaan komputer (read-only)

```powershell
npm run setup:windows:doctor
```

Perintah ini memeriksa Windows, Node.js, npm, keberadaan lockfile, `node_modules`, dan Prisma CLI lokal. Tidak mengubah file, tidak menghubungi registry, dan tidak membuka koneksi database.

## 4. Bootstrap dependency

Pastikan komputer memiliki akses internet dan DNS/npm registry berfungsi, kemudian jalankan:

```powershell
npm run setup:windows:bootstrap
```

Proses ini membuat `package-lock.json` asli dari `package.json` bila belum ada, memvalidasi lockfile, menjalankan `npm ci`, memvalidasi schema Prisma dengan URL loopback placeholder, menghasilkan Prisma Client, dan membuat preview baseline. Proses berhenti jika ada tahap gagal.

Jika gagal karena DNS/proxy/registry, jangan membuat atau mengunduh lockfile dari sumber tidak tepercaya. Periksa koneksi lalu ulangi perintah.

## 5. Verifikasi source dan kualitas aplikasi

```powershell
npm run setup:windows:verify
```

Urutan verifikasi: Prisma validate/generate, schema audit, pre-install audit, seluruh pengujian otomatis, audit guard API admin, TypeScript, ESLint, dan production build. Perintah ini tidak menjalankan `prisma migrate deploy`, tidak mereset database, dan tidak menghubungi PostgreSQL.

## 6. Database QA adalah tahap terpisah

Jangan gunakan database sekolah yang berisi data nyata. Siapkan database PostgreSQL kosong dan disposable dengan nama yang mengandung `_test` atau `_qa`. Isi `DATABASE_URL` dan `DIRECT_URL` di `.env` lokal dengan target QA yang sama. Jangan mengirim `.env` atau password ke chat dan jangan commit file tersebut.

Sebelum ada migrasi:

1. Jalankan `npm run db:validate`.
2. Jalankan `npm run db:baseline:preview` dan simpan output SQL.
3. Tinjau SQL baseline dan cocokkan semua model, enum, indeks, constraint, dan relasi.
4. Ikuti `docs/BUILD-21-DATABASE-BASELINE.md` untuk kebijakan baseline. Jangan menerapkan baseline ke database yang pernah memiliki migrasi atau data.
5. Jalankan preflight dan rehearsal sesuai `docs/BUILD-39-POSTGRES-MIGRATION-GATE.md` serta `docs/BUILD-40-POSTGRESQL-REHEARSAL.md`.
6. Hanya jalankan deployment pada database QA disposable setelah nama database dan persetujuan diverifikasi.

## 7. Menjalankan aplikasi lokal

Jangan mulai sebelum baseline/migrasi QA dan konfigurasi environment yang dibutuhkan sudah berhasil diverifikasi. Setelah itu:

```powershell
npm run dev
```

Buka `http://localhost:3000`. Gunakan data dummy, bukan data calon murid sebenarnya. Uji pendaftaran, verifikasi dokumen, seleksi, hasil, daftar ulang, pembayaran, laporan, hak akses, dan audit.

## 8. Kriteria lulus instalasi uji

- Lockfile asli berhasil dibuat dan konsisten dengan `package.json`.
- `npm ci` selesai tanpa error.
- `prisma validate` dan `prisma generate` lulus.
- `test:all`, `qa:schema`, dan `qa:auth-audit` lulus.
- TypeScript, ESLint, dan production build lulus.
- Baseline ditinjau dan migrasi berhasil pada database QA kosong.
- Browser smoke test dan alur bisnis dengan data dummy lulus.
- Backup dan restore database QA diuji.

## 9. Batasan dan keamanan

- BUILD 41 tidak menyertakan `package-lock.json` palsu. Lockfile harus dihasilkan oleh npm dari registry pada komputer instalasi.
- BUILD 41 tidak menyertakan kredensial, `.env`, database, atau data pendaftar.
- Jangan memakai data pribadi calon murid sebelum review keamanan, privasi, backup, dan uji penerimaan selesai.
- Kelulusan pengujian statis tidak sama dengan kelulusan integrasi database atau kesiapan produksi.
