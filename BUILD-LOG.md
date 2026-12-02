
## BUILD 28 - Audit Access Control & Review
- Added administrator-only audit review page and paginated read-only API.
- Added WIB date, action, and entity filters with bounded page sizes.
- Added key-based sensitive-field redaction for newly written audit payloads and both audit read endpoints.
- Added no-store response headers and BUILD 28 static QA.
- Runtime DB/auth/browser validation remains pending.

## BUILD 29 — System Integration & Workflow Completion
- Added a read-only cross-module workflow overview API for registration, document verification, selection, announcements, finance, and re-registration.
- Added operational warnings for pending/revision documents, undecided or unpublished results, accepted applicants without re-registration records, missing parent/guardian data, missing active selection components, and verified/voided payments without corresponding ledger events.
- Added dashboard workflow control panel with links to the relevant modules, aggregate-only output, active academic year selection, and no-store response headers.
- Added BUILD 29 static regression tests and `qa:workflow` script.
- QA: `npm run test:all` 74/74 PASS; source-level admin API guard audit 37/37 routes and 48/48 handlers PASS; schema static audit PASS with one pre-existing duplicate migration timestamp warning.
- Not run: Prisma validate/generate, PostgreSQL runtime queries, TypeScript, lint, production build, browser E2E.

> Current cumulative package: BUILD 29 (includes BUILD 01–28 plus BUILD 29 workflow integration overview).


## BUILD 30 — Final Integration & Pre-Installation Readiness
- Renamed BUILD 15 notification migration timestamp to `20261117000301_build15_notifications` before first deployment, eliminating the duplicate timestamp with BUILD 13.
- Added `scripts/qa/preinstall-readiness.mjs` and `qa:preinstall` to audit required source files, migration naming/provider, Prisma schema inventory, package scripts, Node version, lockfile, baseline, and environment readiness. Default mode is read-only; `--strict` fails when warnings remain.
- Added BUILD 30 pre-install guide and four static tests.
- BUILD 29 inherited test suite: 74/74 PASS. BUILD 30 suite result recorded in package report.
- Not run: npm ci, Prisma CLI validation/generation, PostgreSQL migration/integration, typecheck, lint, production build, browser E2E, backup/restore. `package-lock.json` and baseline SQL remain pending.
- QA actual: `npm run test:all` 78/78 PASS; `npm run qa:preinstall` 6 PASS / 4 WARN / 0 FAIL; `npm run qa:schema` PASS (33 models, 23 enums, 6 migrations, 0 warning); `npm run qa:auth-audit` 37/37 admin routes guarded (45 API routes total).
- WARN items: package-lock missing, baseline SQL not generated, PostgreSQL credentials unavailable, and R2/production environment placeholders remain. No Prisma runtime, PostgreSQL, typecheck, lint, production build, browser E2E, or backup/restore test was run.

## BUILD 31 — Dependency Lockfile & Environment Setup
- Declared Node.js >=22 and npm >=10.
- Added setup scripts for dependency environment check, real npm lockfile generation, and guarded `npm ci` installation.
- Added local environment diagnostics that do not print secret values.
- Added BUILD 31 dependency setup tests and installation guide.
- Attempted `npm install --package-lock-only --ignore-scripts --no-audit --no-fund`; npm registry request timed out in the build environment. No fabricated `package-lock.json` was added; `npm ci` remains blocked until generated lockfile is reviewed and committed on a network-connected machine.
- No `.env`, credentials, database connections, or migrations were created/run.
- BUILD 31 QA actual: `node --test tests/qa/*.test.mjs` 84/84 PASS; schema audit 33 models / 23 enums / 6 migrations PASS; API authorization source audit 37/37 admin routes PASS; pre-install audit 6 PASS / 4 WARN / 0 FAIL.
- npm lockfile generation attempted in this environment but timed out while contacting registry. The missing lockfile warning remains intentional; no fabricated lockfile included.

## BUILD 32 - Database Baseline Generation & PostgreSQL QA Setup
- Added baseline SQL validation wrapper against every Prisma model and enum.
- Added read-only PostgreSQL QA target preflight for DATABASE_URL and DIRECT_URL; requires matching *_test or *_qa database names and redacts credentials.
- Added BUILD 32 QA tests and Windows PowerShell instructions for baseline review and disposable PostgreSQL migration testing.
- No baseline SQL was generated in this build environment; Prisma CLI/dependencies and PostgreSQL credentials were not available.
- No database connection or migration deployment was performed.

## BUILD 34 — TypeScript, ESLint & Production Build Quality Gate
- Added a guarded quality-gate runner for TypeScript typecheck, ESLint, and Next.js production build.
- Added `qa:quality`, `qa:typecheck`, `qa:lint`, and `qa:build` package scripts.
- Quality gate refuses to run if package-lock identity is invalid/missing or node_modules is absent; it does not auto-install or access npm registry.
- Prisma-related build generation receives loopback-only validation URLs; no migrations are run by this gate.
- Added BUILD 34 tests and Windows/local usage documentation.
- Actual environment has no package-lock.json and no node_modules, so the quality gate is expected to report `QUALITY_GATE_NOT_RUN`. TypeScript, ESLint, and production build are not claimed as passed.

## BUILD 35 — Dependency Manifest Integrity & Safe Lockfile Generation
- Added offline dependency manifest audit for Prisma major alignment, Next.js/ESLint config alignment, React/React DOM alignment, package identity, and lockfile root dependency parity.
- Added opt-in npm registry ping command; it is not called automatically.
- Hardened lockfile generation with bounded npm retry/timeout, backup/restore of an existing lockfile, validation of generated lockfile version and exact root dependency maps, and cleanup of partial output on failure.
- Added BUILD 35 tests covering manifest diagnostics and both lockfile rollback paths.
- Actual environment: Node.js 22.16.0 and npm 10.9.2 available. `npm install --package-lock-only --ignore-scripts --no-audit --no-fund --offline` failed with `ENOTCACHED` because required registry metadata is not cached. No package-lock was fabricated.
- Not run: npm ci, Prisma validate/generate, PostgreSQL, TypeScript, ESLint, production build, browser E2E.

## BUILD 36 — Prisma Schema Validation & Database Baseline Readiness
- Added a read-only baseline readiness audit for schema inventory, PostgreSQL migration provider, active migration files, baseline state, local Prisma CLI, and package-lock presence.
- Hardened baseline generation to use the local Prisma CLI only; it no longer invokes `npx` or implicitly downloads dependencies.
- Generated baseline SQL must pass model/enum coverage validation before preview or apply.
- Added an explicit environment confirmation gate for local migration-folder rebase/apply; the generator still never connects to PostgreSQL or runs migrations.
- Added BUILD 36 static regression tests and PowerShell instructions.
- Environment limitation remains: no `node_modules/prisma/build/index.js` and no `package-lock.json`; Prisma runtime validation and baseline SQL generation are blocked and were not claimed as passed. No PostgreSQL connection or migration was performed.

## BUILD 37 — Guided Dependency Bootstrap & Installation Doctor
- Added read-only `setup:doctor` to inspect Node.js/npm versions, lockfile consistency, `node_modules`, and local Prisma CLI availability without network access or file mutation.
- Added `setup:bootstrap` for a guided sequence: generate/validate lockfile, run guarded `npm ci`, execute Prisma schema validation and client generation with loopback-only validation URLs, then create a baseline SQL preview.
- Bootstrap explicitly does not run `migrate deploy`, does not run baseline `--apply`, and does not connect to PostgreSQL. It stops at the first failed prerequisite.
- Added six BUILD 37 regression tests and Indonesian setup documentation.
- Actual environment: Node.js v22.16.0 and npm 10.9.2. `npm ping --fetch-retries=0 --fetch-timeout=10000` failed with DNS `EAI_AGAIN` for `registry.npmjs.org`. No lockfile or dependency install was fabricated.
- QA actual: `node --test tests/qa/*.test.mjs` 117/117 PASS. Prisma CLI, PostgreSQL, TypeScript, ESLint, production build, and browser E2E remain untested because dependencies/network are unavailable.

## BUILD 38 — Prisma Runtime Verification & Persistent Baseline Preview
- Added `setup:prisma:verify` to check the locally installed Prisma CLI, validate `prisma/schema.prisma`, and generate Prisma Client using the local CLI only.
- Prisma verification uses loopback-only placeholder database URLs and never invokes a database connection or migration.
- Extended baseline preview generation with `--output <project-relative-file>` for a persistent SQL review artifact; refuses overwrites and rejects path traversal outside the project.
- Baseline SQL continues to require model/enum coverage validation. Applying/rebasing migrations remains a separate explicitly confirmed operation.
- Added BUILD 38 regression tests for local CLI enforcement, validation/generation commands, safe environment overrides, output path safety, and blocked-runtime behavior.
- Runtime status: Prisma CLI and package-lock are not available in this build environment. Prisma validate/generate and SQL baseline generation were not run. PostgreSQL, TypeScript, ESLint, production build, and browser E2E remain untested.

## BUILD 39 — PostgreSQL QA Migration Gate
- Added `qa:postgres:migration-gate`, a read-only-by-default gate that validates both PostgreSQL URLs, requires matching `_test`/`_qa` database names, and redacts credentials.
- Added a separate explicit execution mode requiring both `--execute` and `SPMB_QA_ALLOW_MIGRATIONS=1`; it refuses to proceed without local Prisma CLI and a reviewed initial baseline migration that passes schema coverage validation.
- The execution mode invokes only local `prisma migrate deploy`; it does not create databases, run baseline rebase/apply, or target production-like database names.
- Added BUILD 39 regression tests for read-only behavior, missing/mismatched targets, production rejection, opt-in gating, and baseline/CLI prerequisites.
- PostgreSQL migration execution was not run in this build environment because Prisma CLI, generated baseline migration, and QA credentials are unavailable.

## BUILD 40 - PostgreSQL Migration Rehearsal
- Added `scripts/db/postgres-rehearsal.mjs` with offline audit, read-only migration status, and explicitly approved disposable-QA deploy modes.
- Requires matching QA database names and hosts, exact `SPMB_QA_EXPECTED_DATABASE`, and explicit environment opt-ins before any connection or migration.
- Deploy mode runs `prisma migrate status`, `prisma migrate deploy`, and a final `prisma migrate status` using the local Prisma CLI only.
- Added BUILD 40 regression tests and `docs/BUILD-40-POSTGRESQL-REHEARSAL.md`.
- No live PostgreSQL connection or migration was run in the build environment.

## BUILD 41 — Final Windows Installation Test Handoff
- Added a Windows PowerShell handoff script with three explicit modes: read-only Doctor, dependency Bootstrap, and full local Verify.
- Added npm commands `setup:windows:doctor`, `setup:windows:bootstrap`, and `setup:windows:verify`.
- Verify sequence runs local Prisma validation/client generation, schema audit, pre-install audit, complete static suite, API authorization audit, TypeScript, ESLint, and production build.
- The Windows handoff script does not invoke database migration, deployment, reset, or production operations. PostgreSQL QA setup remains a separately approved stage using a disposable empty database.
- Added Indonesian installation handoff guide covering prerequisites, extraction, bootstrap, verification, baseline review, QA database safety, local smoke testing, and acceptance criteria.
- BUILD 41 static regression tests cover Windows prerequisites, command wiring, safety boundaries, and handoff documentation.
- BUILD 40 inherited suite executed in the build environment: 146/146 PASS. BUILD 41's own tests and schema/pre-install/auth audits are recorded below after execution.
- No npm dependency installation, Prisma runtime, PostgreSQL connection/migration, TypeScript, ESLint, production build, or browser E2E is claimed unless executed on the Windows installation computer.

- BUILD 41 actual QA: `node --test tests/qa/*.test.mjs` 154/154 PASS; schema integrity PASS (33 models, 23 enums, 6 migrations, 0 warnings); pre-install audit 6 PASS / 4 WARN / 0 FAIL; API authorization source audit 37/37 admin routes guarded (45 API routes total).
- The four pre-install warnings are expected in this build container: package-lock absent, initial baseline SQL not generated, PostgreSQL QA credentials not configured, and external storage/secret placeholders unresolved.
- Not run in this build container: Windows PowerShell execution, npm ci, Prisma CLI runtime validation/generation, live PostgreSQL, TypeScript, ESLint, production build, browser E2E, and backup/restore. These are explicit steps for the Windows installation test, not claimed as passed.

## BUILD 42 — Production Deployment Foundation
- Menambahkan `deploy:preflight` untuk memeriksa environment produksi secara offline tanpa mencetak secret dan tanpa koneksi layanan.
- Merapikan `.env.example` menjadi daftar environment canonical yang benar-benar digunakan aplikasi (Neon/PostgreSQL, secrets, URL aplikasi, Cloudflare R2).
- Menambahkan panduan deployment produksi, persyaratan domain `.sch.id`, pemisahan QA/production, dan kriteria go-live.
- Tidak melakukan pembelian domain, pembuatan akun cloud, deployment, atau migrasi database.
