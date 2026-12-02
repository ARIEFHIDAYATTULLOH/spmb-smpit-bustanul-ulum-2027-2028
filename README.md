> Current cumulative package: BUILD 30 (includes BUILD 01–29 plus BUILD 30 pre-install readiness).

# SPMB SMP IT Bustanul Ulum 2027/2028

## BUILD 41 — Windows Installation Test Handoff

Paket final sebelum instalasi uji Windows. Baca `docs/BUILD-41-WINDOWS-INSTALLATION-HANDOFF.md`. Jalankan berurutan:

```powershell
npm run setup:windows:doctor
npm run setup:windows:bootstrap
npm run setup:windows:verify
```

Doctor bersifat read-only. Bootstrap membutuhkan akses npm registry. Verify menjalankan Prisma validation/generation, QA statis, TypeScript, ESLint, dan production build. Tidak ada migrasi PostgreSQL otomatis. Gunakan hanya database QA disposable dan data dummy saat tahap integrasi.


Production-oriented foundation for the online student admission system.

## Stack
- Next.js 16 / React 19 / TypeScript
- Tailwind CSS 4
- PostgreSQL + Prisma
- Zod for request validation (to be applied in registration APIs)

## Requirements
- Node.js 22 LTS or newer compatible release
- PostgreSQL 15+

## Local setup (staging/QA first)
1. Use Node.js 22 LTS or newer compatible release and PostgreSQL 15+.
2. Ensure `package-lock.json` has been generated and committed on a machine with npm registry access, then install with `npm ci`.
3. Copy `.env.example` to `.env` and configure a disposable QA database plus private R2 credentials. Never commit `.env`.
4. Run `npm run qa:preinstall` and review every warning.
5. Run `npm run db:validate`, `npm run db:baseline:preview`, and review the generated SQL. Follow `docs/BUILD-21-DATABASE-BASELINE.md` before installing the baseline.
6. Generate Prisma Client with `npm run db:generate`, then run the QA/test commands in `docs/BUILD-30-PREINSTALL-READINESS.md`.
7. Start locally with `npm run dev` only after the database QA setup succeeds.

Open http://localhost:3000.

## Routes in BUILD 01
- `/` public landing page
- `/pendaftaran` registration module placeholder
- `/cek-status` registration status placeholder
- `/admin` committee portal placeholder
- `/api/health` health endpoint

## Important security status
Authentication, role checks, private R2 storage, login throttling, audit events, cross-site mutation checks, security headers, and staff session controls have been added across BUILD 02–17. However, these controls have not yet passed full staging, database, browser, or penetration testing. Do not use real applicant data or expose the system publicly until deployment secrets, migrations, backups, and end-to-end security checks are completed.

## Project principles
- Store only data required for admission.
- Keep applicant documents in private object storage, never public web paths.
- Enforce authorization on the server for every admin operation.
- Use least-privilege database credentials and encrypted transport.
- Keep secrets out of Git and rotate credentials before production.


## Database revision PRD v1.1

The current Prisma schema is the revised BUILD 01-R1 design. See:
- `docs/BUILD-01-DATABASE-REVISION-PRD-1.1.md`
- `docs/BUILD-01.md`

Before database deployment, validate the schema and test a migration against a disposable PostgreSQL database. Do not reset a database that may contain real data.


## Status BUILD

- BUILD 01-R1: revisi skema berdasarkan PRD v1.1.
- BUILD 01-R2: penambahan fondasi persyaratan dokumen, sesi, token akses pendaftar, dan pengaturan situs. Lihat `docs/BUILD-01-R2-FOUNDATION.md`.
- Validasi Prisma, migrasi PostgreSQL, pengujian otomatis, dan proof-of-compatibility Cloudflare masih menunggu eksekusi.

Arsitektur dan kebijakan deployment: `docs/ARCHITECTURE.md`.


## BUILD 02 — Authentication

BUILD 02 source introduces staff login/logout, scrypt password hashing, opaque server-side sessions, role guards, login audit events, basic persistent login throttling, and a one-time Super Admin bootstrap script.

Read `docs/BUILD-02-AUTHENTICATION.md` before configuring or running authentication. BUILD 02 is not validated until Prisma, TypeScript, lint, build, and database integration checks pass.


## BUILD 03 — Public Website

Public routes include `/`, `/profil`, `/persyaratan`, `/jadwal`, and `/pengumuman`. Content intentionally labels dates, quota, and document requirements as pending school confirmation where no official decision has been supplied. See `docs/BUILD-03-PUBLIC-WEBSITE.md`.


## BUILD 04 — Applicant Registration

The public registration wizard and API routes are implemented. Registration requires an active 2027/2028 academic year and an OPEN wave. Documents are uploaded to a private Cloudflare R2 bucket after registration submission. See `docs/BUILD-04-REGISTRATION.md` for setup requirements and pending validation.

## BUILD 05 — Verifikasi Pendaftar
Modul petugas tersedia di `/admin/pendaftar` untuk role SUPER_ADMIN, ADMIN, dan VERIFIKATOR. Modul mencakup pencarian, filter, detail pendaftar, pemeriksaan dokumen, catatan revisi, riwayat verifikasi, dan akses dokumen privat melalui server. Lihat `docs/BUILD-05-VERIFICATION.md` untuk aturan dan batasan.

## BUILD 06 — Seleksi dan Penilaian

Buka `/admin/seleksi` untuk mengatur enam kategori dan menginput nilai calon siswa yang sudah terverifikasi. Hak akses modul ini diberikan kepada SUPER_ADMIN, ADMIN, dan VERIFIKATOR. Bobot dan ambang kelulusan belum diasumsikan; nilai akhir dan keputusan penerimaan belum dihitung sampai sekolah menetapkan aturan resminya. Detail: `docs/BUILD-06-SELECTION.md`.

## BUILD 07 — Hasil Seleksi dan Pengumuman

- Dashboard administrator: `/admin/hasil-seleksi`.
- Penetapan hasil manual: diterima, cadangan, atau tidak diterima.
- Pengumuman publik: `/pengumuman`.
- Cek hasil individual: `/hasil-seleksi` menggunakan nomor pendaftaran dan NISN.
- Nilai akhir hanya dihitung jika bobot seluruh komponen aktif tersedia dan berjumlah 100%.
- Lihat `docs/BUILD-07-SELECTION-RESULTS.md` untuk detail alur dan batasan.


## BUILD 08 — Daftar Ulang\n- Halaman publik: `/daftar-ulang`\n- Dashboard admin: `/admin/daftar-ulang`\n- Lihat `docs/BUILD-08-RE-REGISTRATION.md` untuk cakupan, keamanan, batasan, dan langkah migrasi.\n

## BUILD 09 — Keuangan
- Halaman admin: `/admin/keuangan`
- Mengatur 22 level pekerjaan, tarif SPP/bangunan/pangkal, potongan prioritas, dan diskon pelunasan.
- Lihat `docs/BUILD-09-FINANCE-TARIFF-DISCOUNTS.md` untuk aturan bisnis, batasan, dan langkah migrasi.

## BUILD 10 — Pembayaran
Modul pembayaran admin tersedia di `/admin/pembayaran`. Tagihan harus diterbitkan terlebih dahulu. Pembayaran dicatat per komponen (SPP/bangunan/pangkal); SPP wajib memiliki periode bulan yang tidak duplikat. Pembayaran menunggu verifikasi administrator. Terapkan migration `20261117000100_build10_payments` sebelum menjalankan modul.


## BUILD 11 — Bukti Pembayaran, Kuitansi, dan Laporan
Lihat `docs/BUILD-11-PAYMENT-EVIDENCE-RECEIPTS-REPORTS.md` untuk cakupan, konfigurasi R2, migrasi, dan batasan pengujian.


## BUILD 12 — Dashboard Statistik dan Laporan SPMB
Lihat `docs/BUILD-12-DASHBOARD-ANALYTICS-REPORTS.md` untuk fitur dashboard, definisi perhitungan, ekspor, dan status validasi.

## BUILD 13 — Manajemen Pengguna

Buka `/admin/pengguna` menggunakan akun Super Administrator untuk mengelola akun staf, hak akses modul, penugasan, dan riwayat aktivitas. Terapkan migration `20261117000300_build13_staff_management` sebelum menjalankan aplikasi versi ini. Detail dan batasan: `docs/BUILD-13-STAFF-MANAGEMENT.md`.

## BUILD 14 — Pengaturan Sistem dan Konfigurasi SPMB

Buka `/admin/pengaturan` menggunakan akun SUPER_ADMIN atau ADMIN. Modul ini mengelola identitas sekolah, tahun pelajaran aktif, gelombang, persyaratan dokumen, dan pengumuman. Halaman publik jadwal, persyaratan, pengumuman, header, dan footer membaca konfigurasi aktif. API pendaftaran juga mengikuti tahun pelajaran aktif, tidak lagi mengunci kode 2027/2028. Detail, aturan keselamatan data, dan batasan: `docs/BUILD-14-SYSTEM-CONFIGURATION.md`.


## BUILD 15 — Notifikasi dan Komunikasi
- Buka `/admin/notifikasi` untuk menyiapkan pesan WhatsApp dari template dan melihat riwayat.
- Terapkan migration Prisma BUILD 15 sebelum menjalankan aplikasi.
- Pengiriman WhatsApp masih manual melalui tautan `wa.me`; tidak ada pengiriman otomatis.


## BUILD 16 — Manajemen Dokumen, Arsip, dan Backup Data
- `/admin/arsip`: pencarian dokumen pendaftar, filter status, akses file privat, arsipkan/pulihkan dokumen.
- Pengarsipan hanya menandai metadata; file asli tetap di bucket R2 dan tidak dihapus otomatis.
- `/admin/backup`: snapshot JSON data operasional untuk SUPER_ADMIN. Snapshot tidak mencakup file biner R2, password hash, sesi, atau token.
- Terapkan migration `20261117000400_build16_document_archive` sebelum menjalankan aplikasi.
- Pemulihan snapshot belum otomatis; gunakan prosedur DBA dan uji pada database terpisah. Baca `docs/BUILD-16-DOCUMENT-ARCHIVE-BACKUP.md`.


## BUILD 17 — Keamanan dan System Hardening
- `/admin/keamanan` tersedia untuk Super Administrator guna melihat dan mencabut sesi aktif lain.
- API mutasi dilindungi pemeriksaan Origin dan Fetch Metadata lintas situs.
- Header keamanan global ditambahkan melalui konfigurasi Next.js.
- Sesi staf: maksimum 8 jam dan idle timeout 30 menit.
- Login gagal menggunakan pesan generik; throttling login BUILD 02 tetap aktif.
- Tidak ada migration baru. Baca `docs/BUILD-17-SECURITY-HARDENING.md`.

## Quality Assurance (BUILD 18)
Setelah Node.js terpasang, jalankan `npm run test:static` untuk tes struktur dan invariant source. Jalankan `npm run qa:auth-audit` untuk pemindaian statis penanda autentikasi pada API admin. Hasil audit source bukan jaminan keamanan endpoint; lanjutkan dengan `npm run typecheck`, `npm run lint`, `npm run build`, serta integration dan browser tests pada environment staging.


## BUILD 19
All admin API route files now require explicit module permission checks. Super Admin is the only implicit bypass. Configure permissions for ADMIN/VERIFIKATOR/PANITIA accounts before operational use. See `docs/BUILD-19-MODULE-AUTHORIZATION-SECURITY-REGRESSION.md`.

## BUILD 20 QA commands
- `npm run test:all`: automated source and readiness regression tests.
- `npm run qa:db`: Prisma validation and read-only migration status check; requires `DATABASE_URL` and `DIRECT_URL`.
- `npm run qa:http`: public HTTP smoke test; requires `SPMB_BASE_URL`.
- See `docs/BUILD-20-INTEGRATION-TESTING.md` before using a test database. Do not use production data for QA.

## BUILD 21 — Database Baseline
Sebelum deployment pertama ke PostgreSQL kosong, baca `docs/BUILD-21-DATABASE-BASELINE.md`. Generator baseline tersedia melalui `npm run db:baseline:preview` (aman, hanya preview) dan `npm run db:baseline:apply` (mengarsipkan migrasi incremental lama dan memasang baseline dari schema terkini). Jalankan mode apply hanya jika belum pernah deploy; generator tidak mengubah database.


## BUILD 22 — Schema Integrity

Run `npm run qa:schema` to statically audit Prisma models/enums and active migration folders. After generating a baseline SQL file with BUILD 21, run `npm run qa:baseline -- <path-to-migration.sql>` to check model-table and enum coverage. See `docs/BUILD-22-SCHEMA-INTEGRITY.md` for scope and known blockers.

## BUILD 23 — PostgreSQL Transaction QA

Untuk menguji transaksi PostgreSQL pada database disposable, baca `docs/BUILD-23-TRANSACTION-INTEGRITY.md`, lalu atur `DATABASE_URL` ke database bernama `*_test` atau `*_qa` dan set `SPMB_QA_ALLOW_DATABASE_TESTS=1`. Jalankan `npm run qa:db:transactions`. Perintah ini terpisah dari `npm run test:all` karena membuat dan menghapus tabel QA pada database yang dituju. Jangan arahkan ke database produksi atau database dengan data operasional.

## BUILD 24 — Finance Concurrency & Payment Integrity

Pencatatan pembayaran kini memeriksa ulang tagihan, akumulasi pembayaran, dan periode SPP di dalam transaksi PostgreSQL `SERIALIZABLE`, dengan retry terbatas untuk konflik Prisma `P2034`. Transisi VERIFY/REJECT/VOID memakai conditional update agar tidak diproses dua kali oleh permintaan bersamaan. Baca `docs/BUILD-24-FINANCE-CONCURRENCY.md`. Tes source-level tersedia dalam `npm run test:all`; uji beban bersamaan yang sesungguhnya tetap harus dilakukan di PostgreSQL QA.


### BUILD 25: Financial Ledger & Reconciliation
See `docs/BUILD-25-FINANCE-LEDGER.md` and `docs/BUILD-25-FINANCE-LEDGER-QA.md`. The read-only reconciliation endpoint is `/api/admin/finance/reconciliation`. Historical verified payments are flagged for controlled backfill and are not modified automatically.

## BUILD 26 — Dashboard Arus Kas
- Halaman `/admin/arus-kas` menampilkan arus kas bersih berbasis ledger, pembatalan/reversal, pending, rekap SPP/bangunan/pangkal, tren harian/bulanan, dan aktivitas terbaru.
- Akses mengikuti izin modul REPORTS:VIEW.
- Baca `docs/BUILD-26-FINANCE-CASHFLOW.md`; QA statis melalui `npm run qa:finance:cashflow`.

### BUILD 28 - Audit Access Control & Review
Audit review is available at `/admin/aktivitas` for authorized administrators. The endpoint is read-only, paginated, date-filterable in WIB, and masks configured credential/direct-identifier keys. Run `npm run qa:audit-review` for source-level checks.

## BUILD 29 — Workflow Integration
Dashboard now includes a read-only cross-module workflow overview. Run `npm run qa:workflow` for its static regression tests. See `docs/BUILD-29-WORKFLOW-INTEGRATION.md` for scope and limitations.


## BUILD 30 — Final Integration & Pre-Installation Readiness
- Run `npm run qa:preinstall` for a source/configuration preflight. Use `npm run qa:preinstall -- --strict` to fail on unresolved warnings.
- BUILD 15 migration timestamp was renamed to `20261117000301_build15_notifications` before first deployment to remove a timestamp collision. Do not rename an already-applied migration on an existing database without migration-history reconciliation.
- `package-lock.json` and generated baseline SQL are not included yet. Complete these steps before `npm ci` and any database deployment.
- BUILD 30 is not production approval. Complete PostgreSQL QA, TypeScript, lint, production build, browser E2E, backup/restore, and security checks first. See `docs/BUILD-30-PREINSTALL-READINESS.md`.

## BUILD 31 — Dependency setup

Use Node.js 22+ and npm 10+. Run `npm run setup:check`, then on a machine with npm registry access run `npm run setup:lockfile`. Review and retain the generated `package-lock.json`, then run `npm run setup:install` (guarded `npm ci`). Copy `.env.example` to `.env` and run `npm run setup:env`; this diagnostic does not print secret values. See `docs/BUILD-31-DEPENDENCY-ENVIRONMENT-SETUP.md`.

### BUILD 32 Database QA

See `docs/BUILD-32-DATABASE-BASELINE-POSTGRES-QA.md` for baseline SQL review and disposable PostgreSQL QA setup. Run `npm run qa:postgres:preflight` to validate QA URL configuration without opening a database connection.


## BUILD 33 — Dependency & Prisma Runtime Validation

Setelah `package-lock.json` tersedia dan `npm ci` berhasil, jalankan `npm run setup:runtime` lalu `npm run setup:prisma`. Perintah Prisma menggunakan URL loopback validasi dan tidak menghubungi database. Lihat `docs/BUILD-33-DEPENDENCY-PRISMA-RUNTIME.md`.

## BUILD 34 — Local Quality Gate

After generating and reviewing `package-lock.json` and installing dependencies, run `npm run qa:quality` to execute TypeScript typecheck, ESLint, and production build in sequence. Individual commands are available as `qa:typecheck`, `qa:lint`, and `qa:build`. The gate does not install packages or run database migrations. See `docs/BUILD-34-QUALITY-GATE.md`.

## BUILD 35 — Dependency integrity

Run `npm run setup:manifest` for offline dependency-manifest checks. Run `npm run setup:registry` only when you want to test npm registry connectivity. After connectivity is available, run `npm run setup:lockfile`, review the generated lockfile, then `npm run setup:manifest` and `npm run setup:install`. Lockfile generation restores a previous valid file or removes partial output on failure. See `docs/BUILD-35-DEPENDENCY-INTEGRITY.md`.

## BUILD 36 — Database Baseline Readiness
Jalankan `npm run qa:baseline:readiness` untuk audit read-only kesiapan baseline. Baca `docs/BUILD-36-PRISMA-BASELINE-READINESS.md` sebelum generate atau memasang baseline. Prisma CLI harus tersedia secara lokal; generator tidak akan menggunakan `npx` untuk mengunduh paket. Mode apply memerlukan konfirmasi eksplisit dan hanya boleh dilakukan sebelum deployment pertama.

> Current cumulative package: BUILD 36 (includes BUILD 01–35 plus Prisma baseline readiness safeguards).

## BUILD 37 — Guided installation

Pada komputer Windows, gunakan Node.js 22+ dan npm 10+. Ekstrak ZIP, buka PowerShell di folder proyek, lalu jalankan:

```powershell
npm run setup:doctor
npm run setup:bootstrap
```

`setup:doctor` hanya memeriksa kesiapan lokal. `setup:bootstrap` menyiapkan lockfile dan dependency, memvalidasi Prisma, menghasilkan Prisma Client, lalu membuat preview SQL baseline. Proses berhenti jika registry npm tidak dapat diakses. Perintah ini tidak menjalankan migrasi PostgreSQL dan tidak memasang baseline secara otomatis. Lihat `docs/BUILD-37-GUIDED-BOOTSTRAP.md`.

> Current cumulative package: BUILD 37 (includes BUILD 01–36 plus guided dependency bootstrap and installation diagnostics).

## BUILD 39 — PostgreSQL QA Migration Gate

Gunakan `npm run qa:postgres:migration-gate` untuk memeriksa konfigurasi URL database QA secara read-only. Perintah ini tidak membuka koneksi. Eksekusi migrasi hanya tersedia melalui `-- --execute` bersama `SPMB_QA_ALLOW_MIGRATIONS=1`, Prisma CLI lokal, dan initial baseline yang sudah ditinjau serta lolos validasi. Jangan gunakan pada database produksi. Lihat `docs/BUILD-39-POSTGRES-MIGRATION-GATE.md`.

> Current cumulative package: BUILD 39 (includes BUILD 01–38 plus guarded PostgreSQL QA migration gate).

### PostgreSQL migration rehearsal (BUILD 40)

See [BUILD 40 PostgreSQL rehearsal](docs/BUILD-40-POSTGRESQL-REHEARSAL.md) for offline audit, read-only migration status, and guarded disposable-QA deployment instructions.

## BUILD 42 — Persiapan deployment produksi

Lihat `docs/BUILD-42-PRODUCTION-DEPLOYMENT-FOUNDATION.md` untuk rancangan hosting, database, penyimpanan dokumen privat, domain `.sch.id`, environment produksi, urutan deployment, dan kriteria go-live.

Periksa format environment yang telah disediakan secara offline dengan:

```powershell
npm run deploy:preflight
```

Perintah ini tidak menghubungi layanan cloud dan tidak membuktikan kredensial atau konektivitas. Jangan mengirim `.env` atau rahasia ke chat/repository.
