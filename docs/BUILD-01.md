# BUILD 01 — Project Foundation

**Project:** SPMB SMP IT Bustanul Ulum 2027/2028  
**Date:** 17 November 2026  
**Status:** Foundation scaffold created; database design revised against PRD v1.1; runtime verification pending.

## Delivered
- Next.js App Router + TypeScript project scaffold.
- Tailwind CSS 4 setup and responsive public landing page.
- Public route placeholders: registration and status lookup.
- Admin portal placeholder.
- Health endpoint.
- Environment template and Git ignore rules.
- Revised PostgreSQL Prisma schema aligned with PRD v1.1.
- BUILD 01-R2 foundation additions: document requirements, hashed user sessions, password reset tokens, applicant access tokens, and editable site settings.
- Cloud deployment direction documented: Cloudflare Workers + Neon + private R2, subject to compatibility and capacity proof.
- Database design revision notes and migration safety instructions.

## BUILD 01-R1 database changes
- Flexible `RegistrationWave` records.
- Total quota on `AcademicYear` and optional per-wave quota.
- Explicit free-registration policy (`registrationFeeFree=true`, amount `0`).
- No registration payment tables or payment workflow.
- Separate applicant, parent/guardian, and previous-school entities.
- Private document metadata and verification history.
- Six configurable selection categories.
- Selection scores, final results, announcements, re-registration, and audit logs.

## Verification status
- [x] Project structure exists.
- [x] Database schema draft revised.
- [x] PRD v1.1 decisions documented.
- [ ] `npm install` succeeds in target environment.
- [ ] `npx prisma format` and `npx prisma validate` pass. (Not run in this environment: Prisma CLI is not installed and offline npm cache does not contain it.)
- [ ] `npx prisma generate` succeeds.
- [ ] PostgreSQL migration tested in a disposable database.
- [ ] TypeScript, lint, and production build pass.

## Safety
Do not run `prisma migrate reset` against any database containing real data. Do not enter real applicant data until authentication, authorization, private document storage, backup, and restore have been tested.
