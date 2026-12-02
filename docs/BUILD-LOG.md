# BUILD LOG

## BUILD 13 — 17 November 2026
- Added staff account administration and module permission matrix.
- Added staff task assignment and status tracking.
- Added audit activity viewer and session revocation on disable/password reset.
- Added Prisma migration `20261117000300_build13_staff_management`.
- Added admin dashboard entry to `/admin/pengguna`.
- Static validation and ZIP integrity are checked during packaging; full runtime validation remains pending until dependency installation and database setup.

## BUILD 14 — 17 November 2026
- Added system configuration dashboard for school identity, active academic year, registration waves, document requirements, and announcements.
- Added authenticated GET/PUT system configuration API with validation, transaction, ownership checks, and audit logging.
- Public header/footer now use configured school identity and contact values.
- Public schedule, requirements, and announcements now read active academic year configuration.
- Registration options and registration creation now follow the active academic year; registration numbers derive their year tag dynamically.
- No Prisma schema changes or new migration.
- Static source checks and ZIP integrity are checked during packaging. Full typecheck, lint, build, PostgreSQL migration/integration, R2, and browser tests remain pending.


## BUILD 15 — Notifikasi dan Komunikasi Pendaftar
- Menambahkan template WhatsApp, pencatatan riwayat, status pengiriman manual, halaman admin, dan audit trail.
- Menambahkan migration NotificationLog.
- Pengiriman otomatis belum diaktifkan.
- Validasi runtime menunggu instalasi dependensi dan koneksi database.


## BUILD 16 — Manajemen Dokumen dan Arsip Digital
Status paket: source kumulatif BUILD 01–16 disiapkan.
- Pencarian dan filter dokumen, metadata arsip, akses unduh privat dengan audit log.
- Arsipkan/pulihkan dokumen tanpa menghapus objek R2.
- Snapshot JSON untuk data operasional dengan pembatasan SUPER_ADMIN dan pengecualian kredensial/token/file biner.
- Restore otomatis dan retensi/purge otomatis tidak diaktifkan.
- Validasi runtime, Prisma, database, lint, dan production build masih menunggu instalasi dependensi dan lingkungan uji.


## BUILD 17 — 17 November 2026
- Added API cross-site mutation protection using Origin and Fetch Metadata checks.
- Added global security response headers and production HSTS.
- Added 30-minute idle timeout and 8-hour absolute staff session lifetime, with throttled last-seen updates.
- Changed login failure message to a generic response while retaining persistent login throttling.
- Added Super Admin session monitor and session revocation API with audit logging.
- No Prisma schema changes or new migration.
- Static checks and ZIP integrity are checked during packaging. Full typecheck, lint, production build, browser security review, and penetration tests remain pending.

## BUILD 18 — Quality Assurance Foundation
- Menambahkan tes statis berbasis `node:test` untuk struktur schema/migration, rute inti, validasi pendaftaran, aturan finansial, sesi, middleware, helper izin, dan environment example.
- Menambahkan audit source rute API admin.
- Menambahkan script `test:static` dan `qa:auth-audit`.
- Tidak ada perubahan schema atau migration.
- Tes ini bukan pengganti integration test PostgreSQL/R2 atau browser E2E.


## BUILD 19 — Module Authorization & Security Regression
- Added per-module authorization guard to all admin API route files.
- Removed implicit ADMIN bypass; only SUPER_ADMIN bypasses module permission records.
- Added regression tests and stricter API authorization source audit.
- Runtime/database/browser validation remains pending.

## BUILD 20 — PostgreSQL Integration & Workflow QA
- Added PostgreSQL migration provider lock file.
- Added `qa:db` preflight for Prisma schema validation and read-only migration status.
- Added `qa:http` smoke checks for public pages and read-only public endpoints.
- Added integration-readiness regression tests and `test:all` command.
- Added documented staging sequence, external dependency requirements, and migration-baseline blocker.
- No live database, R2, browser, or end-to-end workflow test was executed during packaging.

## BUILD 21 — Database Baseline Migration & Schema Reconciliation
- Menambahkan generator baseline dari `prisma/schema.prisma` melalui `prisma migrate diff --from-empty`.
- Mode preview menjadi default; pemasangan baseline memerlukan flag `--apply` secara eksplisit.
- Mode apply mengarsipkan migrasi incremental BUILD 10–16 dan membuat satu baseline dari schema terkini. Operasi hanya mengubah file proyek, bukan database.
- Menambahkan dokumentasi prosedur re-baseline dan peringatan untuk database yang sudah pernah deploy.
- SQL baseline belum dihasilkan di lingkungan build karena Prisma CLI/dependensi belum terpasang. Jangan deploy sebelum generator dijalankan dan SQL ditinjau pada proyek lokal.
- Validasi statis BUILD 21 dan ZIP dilakukan saat packaging; validasi Prisma/PostgreSQL, typecheck, lint, build, dan E2E masih pending.
> Current cumulative package: BUILD 21 (includes BUILD 01–20 plus BUILD 21 baseline tooling).

## BUILD 22 — Database Schema Integrity & Migration Validation
- Added a static audit for 32 Prisma models, 22 enums, PostgreSQL migration lock, migration directory naming, and SQL file presence.
- Added optional generated-baseline coverage checks for all model tables and enum types.
- Added five BUILD 22 regression tests. Cumulative `npm run test:all`: 33/33 PASS.
- Static audit PASS. One migration timestamp collision remains between BUILD 13 and BUILD 15 and is documented for pre-deployment cleanup.
- Discovered `package-lock.json` is absent. Offline lockfile generation failed because registry metadata is not cached. `npm ci` is therefore not yet available until a lockfile is generated on a machine with registry access.
- Prisma CLI, PostgreSQL, typecheck, lint, production build, R2, and browser E2E remain unrun.

> Current cumulative package: BUILD 22 (includes BUILD 01–21 plus BUILD 22 schema-integrity tooling).

## BUILD 23 — PostgreSQL Transaction Integrity Testing
- Added opt-in PostgreSQL integration harness for transaction rollback, commit, unique constraints, and foreign-key constraints.
- Harness requires explicit `SPMB_QA_ALLOW_DATABASE_TESTS=1` and a database name containing `_test` or `_qa`; production-like names are blocked.
- Added `npm run qa:db:transactions`; deliberately excluded from `test:all` because it connects to and creates/drops QA tables in a real database.
- Added six static regression tests for safety guards and scenario coverage.
- Source review note: payment aggregate/period checks currently occur before payment creation, leaving a possible concurrent overpayment race for a later finance workflow hardening build.
- Live PostgreSQL integration was not run in this packaging environment; database credentials and installed runtime dependencies are unavailable.

> Current cumulative package: BUILD 23 (includes BUILD 01–22 plus BUILD 23 transaction QA tooling).

## BUILD 24 — Finance Transaction Concurrency & Payment Integrity
- Added serializable transaction helper with bounded P2034 retry.
- Payment creation now rechecks assessment state, pending + verified totals, and SPP month conflicts within the same transaction before insert.
- Payment VERIFY/REJECT/VOID transitions use conditional atomic updates with expected prior state.
- Rejected/voided SPP periods are released within the same transaction as the status transition.
- Retryable callbacks contain database work only; audit logging remains outside.
- Added BUILD 24 static regression tests and operational documentation.
- Static QA: 45/45 PASS; API module guard audit: 32/32 admin routes PASS; ZIP integrity checked after packaging.
- Not run: live PostgreSQL concurrency stress, Prisma validate/generate, TypeScript typecheck, ESLint, Next.js production build, browser E2E. No `node_modules` or QA database was available in the build environment.
- Existing BUILD 22 migration timestamp collision and baseline generation prerequisites remain open.


## BUILD 25 - Financial Ledger & Reconciliation
- Added append-only `FinanceLedgerEntry` records for payment verification and void reversals.
- Added read-only finance reconciliation endpoint with component-level differences and legacy payment detection.
- Added PostgreSQL migration and static QA tests.
- Existing verified payments are intentionally not backfilled automatically.
- Runtime PostgreSQL, Prisma validation, typecheck, lint, and production build remain pending until dependencies and QA database are available.

## BUILD 26 — Financial Dashboard & Cash Flow Monitoring
- Added `/admin/arus-kas` with date filters, ledger-based cash inflow/net/reversals, pending and rejected amounts, component breakdown, daily/monthly trends, and recent ledger events.
- Added `GET /api/admin/finance/cashflow`, guarded by REPORTS:VIEW module permission and staff role validation.
- Cash recognized only from ledger entries; pending/rejected transactions remain informational. Legacy verified payments without ledger are flagged, never backfilled automatically.
- Added six static regression tests and `qa:finance:cashflow` script.
- Runtime PostgreSQL, Prisma, typecheck, lint, production build, and browser E2E remain pending.

> Current cumulative package: BUILD 26 (includes BUILD 01–25 plus BUILD 26 cashflow dashboard).

## BUILD 27 - Financial Export & Accounting Reports
- Added protected XLSX export with Ringkasan, Buku Besar, and Transaksi Pembayaran worksheets.
- Added date-filtered Unduh Excel link on the finance report page.
- Ledger-derived totals, legacy verified-without-ledger warning, strict calendar date validation, WIB timezone, and 20,000-row export caps.
- Read-only export; no automatic ledger backfill or financial mutation.
- QA: 61/61 cumulative static tests PASS; BUILD 27 targeted tests 5/5 PASS; admin API audit 35/35 routes guarded. No DB/runtime/build claim.

## BUILD 29 — System Integration & Workflow Completion
- Added a read-only cross-module workflow overview API for registration, document verification, selection, announcements, finance, and re-registration.
- Added operational warnings for pending/revision documents, undecided or unpublished results, accepted applicants without re-registration records, missing parent/guardian data, missing active selection components, and verified/voided payments without corresponding ledger events.
- Added dashboard workflow control panel with links to the relevant modules, aggregate-only output, active academic year selection, and no-store response headers.
- Added BUILD 29 static regression tests and `qa:workflow` script.
- Static tests and source-level authorization audit are packaging checks only. PostgreSQL, Prisma, TypeScript, lint, production build, and browser E2E remain pending.

> Current cumulative package: BUILD 29 (includes BUILD 01–28 plus BUILD 29 workflow integration overview).

## BUILD 29 — System Integration & Workflow Completion
- Added a read-only cross-module workflow overview API for registration, document verification, selection, announcements, finance, and re-registration.
- Added operational warnings for pending/revision documents, undecided or unpublished results, accepted applicants without re-registration records, missing parent/guardian data, missing active selection components, and verified/voided payments without corresponding ledger events.
- Added dashboard workflow control panel with links to the relevant modules, aggregate-only output, active academic year selection, and no-store response headers.
- Added BUILD 29 static regression tests and `qa:workflow` script.
- QA: `npm run test:all` 74/74 PASS; source-level admin API guard audit 37/37 routes and 48/48 handlers PASS; schema static audit PASS with one pre-existing duplicate migration timestamp warning.
- Not run: Prisma validate/generate, PostgreSQL runtime queries, TypeScript, lint, production build, browser E2E.

> Current cumulative package: BUILD 29 (includes BUILD 01–28 plus BUILD 29 workflow integration overview).


## BUILD 33 — Dependency Installation & Prisma Runtime Validation
- Added local runtime preflight for Node.js/npm, lockfile identity, node_modules, and Prisma CLI availability.
- Added guarded Prisma validation + client generation command. Child processes receive only a loopback validation URL; no PostgreSQL connection or migration is performed.
- Added BUILD 33 regression tests and Windows PowerShell installation guide.
- npm lockfile generation was attempted in packaging but timed out due registry/network availability; no lockfile was fabricated.
- Prisma validate/generate, TypeScript, ESLint, production build, and PostgreSQL QA remain pending until dependencies and a QA environment are available.

> Current cumulative package: BUILD 33 (includes BUILD 01–32 plus BUILD 33 runtime validation tooling).
