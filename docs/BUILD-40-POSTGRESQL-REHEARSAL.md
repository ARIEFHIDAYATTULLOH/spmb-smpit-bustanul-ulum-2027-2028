# BUILD 40 - PostgreSQL Migration Rehearsal

BUILD 40 adds a staged rehearsal command for PostgreSQL migration readiness.

## Modes

```powershell
npm run qa:postgres:rehearsal
```

Offline audit only. It validates PostgreSQL URL shape, matching QA database names and hosts, the migration provider lock, baseline presence/shape, and local Prisma CLI presence. It does not open a network connection.

Read-only migration status:

```powershell
$env:SPMB_QA_EXPECTED_DATABASE = "spmb_qa"
$env:SPMB_QA_ALLOW_CONNECTION = "1"
npm run qa:postgres:rehearsal -- --connect
```

This runs only `prisma migrate status`. It requires both URLs to point to the same QA host and database and requires the exact database-name confirmation.

Migration deployment rehearsal:

```powershell
$env:SPMB_QA_EXPECTED_DATABASE = "spmb_qa"
$env:SPMB_QA_ALLOW_MIGRATIONS = "1"
$env:SPMB_QA_DATABASE_DISPOSABLE = "1"
npm run qa:postgres:rehearsal -- --deploy
```

**Warning:** `--deploy` changes the schema of the selected QA database. Use only a disposable database that may be rebuilt. The script checks exact database-name confirmation, QA naming, matching hosts, explicit migration consent, a PostgreSQL provider lock, a baseline SQL file, and a locally installed Prisma CLI. It runs migration status, deploy, then migration status again. It does not create or drop databases and does not reset data.

## Current environment result

The project build environment does not contain `package-lock.json`, the local Prisma CLI, a reviewed initial baseline SQL, or a reachable PostgreSQL QA database. Therefore BUILD 40 tests only the guard logic and static project integrity. It does **not** claim a live PostgreSQL migration rehearsal has passed.

Run static tests with:

```powershell
npm run test:all
```
