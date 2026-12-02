# BUILD-49 — Prisma Runtime Migration to Cloudflare Hyperdrive

## Scope

This change migrates the application's Prisma runtime connection lifecycle. It does **not** alter the Prisma schema, SQL migrations, stored data, registration rules, selection rules, or finance/payment calculations.

The source archive contains three existing Prisma migration directories. This patch does not add, edit, or delete any SQL migration.

## Runtime design

- Cloudflare Worker requests resolve PostgreSQL through `getCloudflareContext({ async: true })` and `env.HYPERDRIVE.connectionString`.
- `PrismaClient` is constructed from `PrismaPg` only when `getDb()` is requested. There is no module-scope or `globalThis` Prisma singleton.
- `getDb()` uses React `cache()` to share the client within a Server Component render/request scope. Route handlers call it at the start of each database-consuming handler. Cloudflare/Hyperdrive owns the upstream connection pool; the Worker must not hold a process-global pool/client across requests.
- Local Next.js development can fall back to `process.env.DATABASE_URL` only when the OpenNext Cloudflare context is unavailable and `NODE_ENV !== 'production'`.
- Cloudflare Preview/production must resolve the HYPERDRIVE binding. In production, a missing binding is a hard error; it does not silently fall back to a direct database URL.
- The 58 modules that used the old `prisma` export now import `getDb()` and create a local client inside their async page/route/helper function. Existing Prisma query bodies and transaction callbacks are retained.

## Transactions

The existing `$transaction` callback form is preserved. The finance serializable transaction helper still uses `Prisma.TransactionIsolationLevel.Serializable`, the same retry limit, wait limit, and timeout. Do not move external effects (Google Drive, email, WhatsApp) into retryable transaction callbacks.

## Migration commands versus runtime connections

`HYPERDRIVE` is for application runtime queries. Prisma schema changes and migration commands are control-plane operations and must use the direct Neon connection (`DIRECT_URL`), not the Hyperdrive Worker binding.

This patch contains no schema change. Therefore, do not run `prisma migrate dev`, `migrate reset`, or any schema-changing command as part of installing this runtime patch. Check status only after the patch passes local tests. If a future schema migration is required, review it separately, rehearse against a disposable QA database, and use the approved production migration gate.

## Required validation on the workstation

1. `node scripts/db/verify-hyperdrive-runtime.mjs`
2. `npm run typecheck`
3. `npm run test:storage`
4. `npm run test:complete`
5. Set `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` to the local QA database and run `npm run build`.
6. Run `npx opennextjs-cloudflare build`.
7. Run `npx opennextjs-cloudflare preview` with the same local Hyperdrive variable.
8. Re-test `/api/health`, registration options, login, and read/write flows against the QA database.

Do not deploy until all gates pass. A successful TypeScript/build result alone does not prove the database runtime works.

## Production requirements

- The Worker must have the `HYPERDRIVE` binding configured to the existing production Hyperdrive ID.
- Keep the Hyperdrive origin credentials in the Hyperdrive configuration, not in source code or a Worker `DATABASE_URL` secret.
- Runtime application secrets such as `AUTH_SECRET` and `PASSWORD_PEPPER` must be configured as Cloudflare Worker secrets before production traffic is enabled.
- `DIRECT_URL` remains a workstation/CI migration variable and is not required by the Worker runtime.
- Google Drive OAuth credentials and `SPMB_STORAGE_PROVIDER=GOOGLE_DRIVE` are separate storage-runtime settings and must be audited before deployment.

## Rollback

The installer creates a timestamped backup of every file it replaces. To roll back, restore the matching files from that backup directory. Do not run `git clean`, `git reset`, `git checkout`, or delete project data.
