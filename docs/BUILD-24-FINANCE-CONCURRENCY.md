# BUILD 24 - Finance Transaction Concurrency & Payment Integrity

## Scope

This build hardens payment writes against concurrent requests. It does not change fee policy, tariff values, discount eligibility, or the rule that discounts apply only to SPP and building, never pangkal.

## Changes

1. Added `runSerializableFinanceTransaction` with PostgreSQL `SERIALIZABLE` isolation, bounded wait/timeout, and up to three attempts for Prisma `P2034` serialization conflicts.
2. Payment creation now re-reads the issued assessment and aggregates pending + verified amounts inside the same serializable transaction before inserting a payment.
3. SPP period conflicts are checked inside that transaction and remain protected by the database unique constraint on `(registrationId, monthCode)`.
4. Payment VERIFY, REJECT, and VOID transitions use conditional `updateMany` claims that include the expected prior status. A second concurrent operator cannot apply the same transition twice.
5. Rejection and void release SPP period rows inside the same transaction as the status change.
6. Audit log writes and other external side effects remain outside retryable transaction callbacks.

## Why SERIALIZABLE

The payment limit check is an aggregate over multiple rows. A simple read followed by create can race with another request. PostgreSQL serializable isolation detects conflicting interleavings; Prisma reports retryable transaction conflicts as `P2034`. The helper retries only that known conflict and does not retry arbitrary failures.

## QA

Run static QA:

```bash
npm run test:all
npm run qa:auth-audit
```

After installing dependencies and configuring a disposable PostgreSQL QA database, run:

```bash
npm run db:validate
npm run db:generate
npm run qa:db:transactions
```

The static tests verify source-level safeguards only. They do not prove live concurrent behavior. A proper integration test should submit simultaneous payment requests for the same registration/component and confirm that the accepted total never exceeds the issued amount; a second test should race two requests for the same SPP month and confirm exactly one succeeds.

## Operational notes

- Never point QA scripts at production.
- Do not put email, WhatsApp, R2 uploads, or other external side effects inside `runSerializableFinanceTransaction` callbacks because callbacks may be retried.
- A conflict response (HTTP 409) means the operator should refresh the payment record before retrying.
- Receipt numbering remains unique and is created during the conditional VERIFY transition.
- This build does not implement a client-provided idempotency key. Network retries after an unknown client timeout should be reconciled by checking the payment list before creating another record.

## Known limitations

- No live PostgreSQL database was available during packaging, so no real concurrency stress test, Prisma validation, migration, or browser test is claimed.
- Existing BUILD 22 notes about migration timestamp collision and baseline generation remain open; resolve them before first deployment.
