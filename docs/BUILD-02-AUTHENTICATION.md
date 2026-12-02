# BUILD 02 — Authentication & Authorization

**Project:** SPMB SMP IT Bustanul Ulum 2027/2028  
**Status:** IMPLEMENTED IN SOURCE — VALIDATION PENDING

## Implemented

- Staff login endpoint with Zod input validation.
- Password hashing using Node.js `scrypt` (N=16384, r=8, p=1, 64-byte key).
- Constant-time password comparison.
- Opaque 256-bit session tokens; only SHA-256 token hashes are stored in PostgreSQL.
- HttpOnly, SameSite=Strict session cookie; Secure in production; 8-hour expiry.
- Server-side session lookup and active-account enforcement.
- Role type support for SUPER_ADMIN, ADMIN, VERIFIKATOR, PANITIA.
- Server-side `requireStaff()` guard and role restriction helper.
- Logout revokes the server-side session and clears the cookie.
- Login audit events.
- Persistent failed-login tracking and basic 15-minute threshold (8 failures per email/IP combination).
- One-time bootstrap script for the first Super Admin. It refuses to run if a Super Admin already exists.

## Security notes and remaining gates

1. `AUTH_SECRET` and `PASSWORD_PEPPER` must be separate random secrets of at least 32 characters. Generate them locally; never send them in chat. Rotating `PASSWORD_PEPPER` requires a planned password re-hash/reset process, while rotating `AUTH_SECRET` invalidates active sessions.
2. Use HTTPS in production. Secure cookies are enabled when `NODE_ENV=production`.
3. Configure trusted proxy headers correctly in the final hosting environment. The app prefers `cf-connecting-ip` when present.
4. The login-attempt throttle is a baseline. Before public launch, add platform-level rate limiting/WAF and test distributed concurrency.
5. Add account recovery flow only after the school confirms its verified administrator email process.
6. Add MFA for Super Admin before production release.
7. Add session management UI and forced logout for deactivated accounts in a later hardening pass.
8. Do not expose password hashes, raw session tokens, reset tokens, or private documents in logs or API responses.
9. The initial Super Admin must be created from a trusted local terminal after the database schema has been migrated.

## Database change

`LoginAttempt` was added to `prisma/schema.prisma`. The schema also relies on the R2 models:
`UserSession`, `PasswordResetToken`, `RegistrationAccessToken`, and `SiteSetting`.

No migration was generated or applied in this build because Prisma CLI/dependencies and a disposable PostgreSQL instance have not been validated in this environment. Generate and review migrations only after `prisma validate` passes and the full initial schema migration strategy is confirmed.

## Local bootstrap (after dependency install and database migration)

PowerShell example:

```powershell
$env:BOOTSTRAP_ADMIN_NAME = "SPMB Super Admin"
$env:BOOTSTRAP_ADMIN_EMAIL = "admin@domain-sekolah.sch.id"
$env:BOOTSTRAP_ADMIN_PASSWORD = "Use-A-Unique-Password-Of-At-Least-14-Chars"
npm run auth:bootstrap
Remove-Item Env:BOOTSTRAP_ADMIN_NAME
Remove-Item Env:BOOTSTRAP_ADMIN_EMAIL
Remove-Item Env:BOOTSTRAP_ADMIN_PASSWORD
```

Use a real school-managed email and a unique password. Do not put credentials in source control or share them in chat.

## API

- `POST /api/auth/login` — accepts `{ "email": "...", "password": "..." }`.
- `POST /api/auth/logout` — revokes the current session.
- `/admin` — staff login page.
- `/admin/dashboard` — server-protected dashboard.
- `/admin/forbidden` — insufficient-role page.

## Verification status

- Source files created: PASS
- `package.json` JSON parse: PASS
- Prisma format/validate/generate: NOT RUN
- TypeScript: NOT RUN
- ESLint: NOT RUN
- Production build: NOT RUN
- End-to-end login/logout: NOT RUN
- Database migration and rate-limit concurrency: NOT RUN

BUILD 02 must not be marked PASS until all pending checks pass in a clean environment.
