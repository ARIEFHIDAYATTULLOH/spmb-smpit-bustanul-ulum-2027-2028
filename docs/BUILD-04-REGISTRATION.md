# BUILD 04 — Applicant Registration

**Project:** SPMB SMP IT Bustanul Ulum 2027/2028  
**Status:** SOURCE IMPLEMENTED — VALIDATION PENDING

## Implemented

- Public registration options endpoint for the active 2027/2028 academic year.
- Only OPEN waves within their configured start/end dates are exposed.
- Registration wizard: applicant identity/address, parent/guardian, previous school, confirmation.
- Zod server-side validation, including mandatory privacy/data-processing consent confirmation.
- Required minimum of one parent/guardian.
- NIK (16 digits) and NISN (10 digits) validation when supplied.
- Transactional creation of Applicant, parent records, previous-school record, Registration and registration access token.
- Random, non-sequential registration number.
- Quota checks for academic year and wave.
- Checks that the selected wave belongs to the active academic year.
- Checks that registration fee configuration remains free and Rp0.
- Registration access code is returned once and only its hash is stored.
- Private R2 document upload endpoint with MIME and size checks and registration-token authorization.
- Documents stored under a non-public bucket key; no public URL is generated.
- User-facing registration confirmation with number, private access code, and document upload.

## Important operational constraints

1. A matching active AcademicYear row for `2027/2028` and at least one OPEN RegistrationWave must exist. Otherwise the form correctly remains closed.
2. R2 credentials and a private bucket must be configured before document uploads work.
3. Active DocumentRequirement rows override fallback document labels, size limits and MIME types.
4. The access code is displayed once after registration. Applicants must save it. Recovery/OTP verification is a later feature.
5. Quota checks run in a Serializable transaction, but production concurrency behavior must be tested against the actual Neon/PostgreSQL deployment.
6. NIK and NISN are globally unique in the current schema. A duplicate is rejected and referred to the committee. Cross-year profile reuse/history design should be reviewed before accepting repeat applications in future academic years.
7. No registration fee or payment transaction is collected.
8. Document upload is performed after registration is submitted. Missing required documents remain pending and must be handled by verification workflow.
9. The access token expires after 90 days. This duration must be reviewed against the full admissions calendar before production.
10. Server-side uploads are limited to 5 MB by default. Configure platform request body limits and adjust the design if larger documents are required.

## API routes

- `GET /api/registrations/options`
- `POST /api/registrations`
- `POST /api/registrations/[registrationNumber]/documents` with `x-registration-token` header and multipart fields `type`, `file`.

## Validation status

- Source files created: PASS
- package.json JSON parse: PASS
- Required API/page files present: PASS
- TypeScript: NOT RUN
- ESLint: NOT RUN
- Prisma format/validate/generate: NOT RUN
- PostgreSQL integration and serializable quota race tests: NOT RUN
- R2 upload integration and private-bucket verification: NOT RUN
- Browser E2E/mobile QA: NOT RUN

BUILD 04 is not a production release until the pending checks pass.
