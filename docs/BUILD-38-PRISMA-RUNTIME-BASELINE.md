# BUILD 38 — Prisma Runtime Verification & Baseline Preview

## What's new
- Added `npm run setup:prisma:verify` to verify the locally installed Prisma CLI, execute `prisma validate`, and generate Prisma Client.
- The verifier uses only `node_modules/prisma/build/index.js`; it never invokes `npx` or downloads a CLI implicitly.
- Prisma commands receive loopback-only placeholder `DATABASE_URL` and `DIRECT_URL` values. No PostgreSQL connection is attempted.
- The baseline preview generator now accepts `--output <project-relative-file>` to retain a SQL preview for review.
- Persistent preview output refuses overwrite and rejects paths outside the project directory. The generated SQL must still pass model/enum coverage validation.
- Baseline installation remains a separate, explicitly confirmed operation. No migration is applied to a database.

## Commands
```powershell
npm run setup:prisma:verify
npm run db:baseline:preview -- --output artifacts/spmb-initial-baseline-preview.sql
npm run qa:baseline:validate -- artifacts/spmb-initial-baseline-preview.sql
```

Run the Prisma verification only after `npm ci` has completed successfully. Review the SQL preview and confirm the project has never been deployed before considering the separate baseline apply procedure.

## Actual BUILD 38 environment status
- Source-level QA is run as part of this build.
- This build environment does not have `node_modules/prisma/build/index.js` or a valid `package-lock.json`; therefore the new runtime verifier is expected to stop with `PRISMA_RUNTIME_BLOCKED`.
- Prisma CLI validation, Prisma Client generation, SQL baseline generation, PostgreSQL integration, TypeScript, ESLint, production build, and browser E2E are not claimed as passed.
- No npm dependency install, database connection, migration deployment, or baseline apply was performed.
