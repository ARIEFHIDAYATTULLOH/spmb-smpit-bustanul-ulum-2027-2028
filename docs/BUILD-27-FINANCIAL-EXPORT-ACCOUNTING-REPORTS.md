# BUILD 27 - Financial Export & Accounting Reports

## Scope
- Adds a permission-protected XLSX export at `GET /api/admin/finance/reports/export`.
- Adds an **Unduh Excel** action to `/admin/laporan-keuangan`, using the same WIB date filters as the on-screen report.
- Workbook sheets: `Ringkasan`, `Buku Besar`, and `Transaksi Pembayaran`.
- Summary amounts are derived from `FinanceLedgerEntry`; pending/rejected transactions are shown only in the payment-detail sheet and are not counted as cash inflow.
- Includes a count of verified historical payments that do not yet have a `PAYMENT_VERIFIED` ledger event. No automatic backfill is performed.

## Safety and limits
- Requires `REPORTS/VIEW` module permission and an allowed staff role (`SUPER_ADMIN`, `ADMIN`, `PANITIA`).
- Requires real ISO calendar dates in `YYYY-MM-DD` form, interpreted in `Asia/Jakarta`.
- Maximum date span: three years.
- Maximum export size: 20,000 ledger rows and 20,000 payment rows. Larger periods return HTTP 413 and must be narrowed.
- Export is read-only and does not mutate payments, receipts, or ledger entries.
- Response is marked `private, no-store` / `no-store` to avoid caching sensitive financial data.

## Validation
- `npm run test:all`
- `npm run qa:finance:export`
- `node scripts/qa/audit-api-auth.mjs`

These checks are source/static QA only. PostgreSQL integration, Excel workbook opening in desktop Excel/LibreOffice, full TypeScript typecheck, lint, and production build remain to be performed in the installation environment.
