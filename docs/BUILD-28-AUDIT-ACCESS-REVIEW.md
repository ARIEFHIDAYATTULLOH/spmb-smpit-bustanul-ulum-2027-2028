# BUILD 28 - Audit Access Control & Review

## Scope
- Adds administrator-only audit review at `/admin/aktivitas`.
- Adds read-only `GET /api/admin/audit-logs` with AUDIT_LOG/VIEW module permission plus SUPER_ADMIN/ADMIN role restriction.
- Supports WIB date range, action and entity filters, stable newest-first ordering, and bounded pagination (10-100 rows).
- Redacts credential and direct-identifier keys before audit payloads are persisted by `writeAuditLog` and before legacy/new audit endpoints return payloads.
- Adds `Cache-Control: private, no-store` to audit responses.

## Redaction behavior
Sensitive keys include passwords, tokens, secrets, cookies, authorization values, NIK, NISN, phone, email, address, bank/account identifiers, storage keys, document/proof URLs, reset and activation codes. Redaction is key-based; callers must not place secrets inside generic unlabelled string fields. Audit payload depth, array length, object key count, and string length are bounded.

## Operational notes
- Audit review is read-only and does not provide edit/delete actions.
- Existing records are redacted when read, but are not rewritten in the database.
- This is an application-level audit trail, not tamper-proof external/WORM storage. Production deployments should separately back up the database and consider exporting security logs to restricted external storage.
- Access requires both AUDIT_LOG/VIEW and administrator role. SUPER_ADMIN bypass behavior remains defined by the central module authorization helper, but this page/API still applies the explicit administrator role restriction.

## Validation
- `npm run qa:audit-review`
- `npm run test:all`
- `npm run qa:auth-audit`

Static source tests only. Runtime permission tests, PostgreSQL query behavior, TypeScript, lint, and browser checks remain pending in the installation environment.
- Adds a dashboard shortcut for administrator roles.
