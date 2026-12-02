# SPMB Architecture and Deployment Decisions

## Approved project direction

- Application framework: Next.js App Router + TypeScript.
- Database: PostgreSQL managed by Prisma.
- Initial production hosting target: Cloudflare Workers using the Next.js OpenNext adapter, subject to compatibility proof.
- PostgreSQL hosting target: Neon free tier, using the Prisma Neon driver adapter for the Workers runtime, subject to capacity and backup review.
- Private object storage target: Cloudflare R2 free allowance, subject to capacity review.
- Initial cost objective: Rp0 monthly operating cost for the first year, only while free-tier limits and operational safeguards remain sufficient.
- Local acceptance environment: Windows computer at the school, after the complete release candidate is delivered.

## Important compatibility gate

The production target is not considered approved for launch merely because the app works with `next dev` or `next build` locally. Before release, the team must verify:

1. The exact Next.js version and selected Cloudflare/OpenNext adapter combination. Cloudflare now recommends vinext for new projects, but it is beta; it will not be adopted without a successful compatibility and regression test.
2. Runtime compatibility for every used Node.js API and dependency.
3. Prisma Client with `engineType = "client"` and `@prisma/adapter-neon` in the Workers runtime.
4. Separate pooled application and direct migration connection strings (`DATABASE_URL` and `DIRECT_URL`).
5. Connection pooling behavior under concurrent applicant submissions.
6. R2 private upload, authorized download, content-type verification, and deletion/retention flows.
7. Environment secret configuration without committing credentials.
8. Logs, error reporting, backup, and restore procedures.
9. Free-tier limits using realistic load and file-volume tests.

If a component is not compatible with Workers, choose a compatible adapter or hosting option without changing the product requirements or exposing private documents.

## Database URL policy

- `DATABASE_URL` is the application connection string.
- `DIRECT_URL` is reserved for migration tooling if a pooled application URL is used.
- Both values must be stored as secrets in production.
- Never paste production credentials into source code, documentation, screenshots, or chat.

## File storage policy

- Applicant documents must remain private by default.
- The database stores an opaque `storageKey`, not a public URL.
- The server validates size and file content; browser-provided MIME metadata is not trusted.
- Downloads require an authenticated staff session or a short-lived applicant authorization flow.
- Use randomized object keys; do not put NIK, full name, or registration number in object paths.

## Cost policy

The Rp0 objective is a planning constraint, not a guarantee. If actual traffic, database usage, storage, backups, or security requirements exceed free allowances, the school must be informed before any paid service is activated. No paid upgrade or purchase is assumed to be authorized.
