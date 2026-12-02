# BUILD 01 — Database Design Revision (PRD v1.1)

**Project:** SPMB SMP IT Bustanul Ulum 2027/2028  
**Revision:** BUILD 01-R1  
**Date:** 17 November 2026  
**Baseline:** PRD v1.1  
**Status:** Schema draft updated; migration and database validation not yet executed.

## 1. Decisions reflected

- Registration waves are data-driven and can be added/closed/archived by authorized administrators.
- Total quota is an optional integer on `AcademicYear` until the school sets it.
- Each `RegistrationWave` has an optional integer quota. `null` means no separate wave cap.
- Registration fee is explicitly free: `registrationFeeFree=true`, `registrationFeeAmount=0`.
- No payment, invoice, transfer-proof, or payment-verification table is included for registration.
- Six distinct selection categories are modeled: ADMINISTRATION, QURAN_RECITATION, GENERAL_INTERVIEW, ACADEMIC_TEST, APPLICANT_INTERVIEW, PARENT_INTERVIEW.
- Selection weights remain nullable because the school has not approved scoring weights/formula.
- Private documents are stored by `storageKey`, not public URL.

## 2. Entity overview

- `AcademicYear`: school year and total quota / free-registration policy.
- `RegistrationWave`: flexible registration waves, dates, status, and optional quota.
- `Applicant`: reusable identity record.
- `ApplicantParent`: father, mother, or guardian data.
- `PreviousSchool`: previous school details.
- `Registration`: application for one academic year and one wave.
- `ApplicantDocument`: private uploaded documents and review state.
- `VerificationLog`: history of administrative verification actions.
- `SelectionComponent`: configurable selection categories for the academic year.
- `SelectionScore`: applicant score per component and evaluator.
- `SelectionResult`: final decision and optional final score.
- `Announcement`: public announcement content and publication state.
- `ReRegistration`: post-acceptance registration tracking.
- `User`: internal staff accounts.
- `AuditLog`: trace of sensitive administrative changes.

## 3. Important integrity rules

1. `registrationNumber` is unique.
2. One applicant can have at most one registration per academic year (`academicYearId + applicantId`).
3. A wave belongs to exactly one academic year.
4. A registration references an academic year and a wave. Application service must verify that both belong to the same year.
5. The service layer must enforce wave open dates/status before accepting a submission.
6. The service layer must enforce total and wave quotas transactionally. PostgreSQL check constraints cannot safely enforce aggregate counts across registrations.
7. A wave quota must not cause accepted registrations to exceed the approved total quota. This is enforced in the transactional service layer.
8. Registration is free. Do not add a registration payment flow.
9. Selection score must be within `0..maxScore`; validate in service layer and preferably add a database check constraint in a reviewed SQL migration.
10. Selection component category is unique per academic year.
11. `storageKey` must refer to private object storage. Never expose it directly to unauthenticated users.
12. Deletion of applicant/registration data should be restricted by retention and audit policy, not offered as routine UI action.

## 4. Selection categories

| Category | Display label |
|---|---|
| ADMINISTRATION | Administrasi |
| QURAN_RECITATION | Baca Al-Qur'an |
| GENERAL_INTERVIEW | Wawancara |
| ACADEMIC_TEST | Tes Akademik |
| APPLICANT_INTERVIEW | Wawancara Calon Murid |
| PARENT_INTERVIEW | Wawancara Orang Tua |

The two interview categories remain separate as directed by PRD v1.1. The school must define distinct rubrics to prevent duplicate assessment. `weight` remains nullable until the official scoring formula is approved.

## 5. Migration and compatibility notes

The previous BUILD 01 schema was a preliminary draft with `User` and a flat `Registration` model. This revision normalizes applicant, parent, school, wave, document, verification, selection, announcement, and re-registration data.

No production migration has been generated or applied. Before deployment:
- Confirm whether the previous schema has ever been migrated to a persistent database.
- If no database has been deployed, create a clean initial migration from this schema.
- If an existing database contains real data, create a reviewed forward migration and data backfill. Do not reset or drop the database.
- Run `npx prisma format`, `npx prisma validate`, `npx prisma generate`.
- Run migration against a disposable test database first.
- Add automated tests for quota race conditions, wave/year consistency, unique applicant registration, free-registration behavior, and selection-score bounds.

## 6. Remaining decisions

- Total intake quota (integer).
- Whether quotas are allocated to each wave or only the total.
- Official opening/closing dates for each wave.
- Required document list and size limits.
- Selection score ranges, weights, pass thresholds, and final formula.
- Retention period for applicant data and uploaded documents.
- Production database and private object-storage provider.

## 7. BUILD 01-R1 acceptance checklist

- [x] PRD v1.1 decisions represented in the Prisma schema.
- [x] Flexible waves modeled as records, not hard-coded fields.
- [x] Total and per-wave quota represented as nullable integers.
- [x] Free registration represented explicitly; no payment model.
- [x] Six selection categories represented distinctly.
- [x] Applicant, parent, school, document, verification, and selection entities separated.
- [x] Private document storage key represented without public URL.
- [ ] Prisma validation executed in project environment.
- [ ] Migration generated and tested on disposable PostgreSQL.
- [ ] Transactional quota enforcement implemented and tested.
- [ ] Authentication and role authorization implemented.

**Result:** Database design revision prepared. Not yet production-validated.
