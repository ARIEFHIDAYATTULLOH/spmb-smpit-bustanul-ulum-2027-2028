import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const api = fs.readFileSync('src/app/api/admin/finance/cashflow/route.ts', 'utf8');
const page = fs.readFileSync('src/app/admin/arus-kas/page.tsx', 'utf8');
const client = fs.readFileSync('src/app/admin/arus-kas/cashflow-dashboard.tsx', 'utf8');
const financePage = fs.readFileSync('src/app/admin/keuangan/page.tsx', 'utf8');

test('BUILD 26 cashflow API enforces module permission and staff role', () => {
  assert.match(api, /authorizeApiModule\('REPORTS', 'VIEW'\)/);
  assert.match(api, /getCurrentStaff\(\)/);
  assert.match(api, /403/);
});

test('cashflow range validates ISO dates and caps range at three years', () => {
  assert.match(api, /\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$/);
  assert.match(api, /366 \* 3 \* 86400000/);
  assert.match(api, /Asia\/Jakarta/);
});

test('cashflow totals use ledger entries and separate pending payments', () => {
  assert.match(api, /financeLedgerEntry\.findMany/);
  assert.match(api, /status: 'PENDING_VERIFICATION'/);
  assert.match(api, /pendingAmount/);
  assert.match(api, /legacyVerifiedWithoutLedger/);
});

test('cashflow groups amounts by component and both daily and monthly periods', () => {
  assert.match(api, /byComponent/);
  assert.match(api, /monthlyTrend/);
  assert.match(api, /trend:/);
});

test('cashflow dashboard is server-protected and linked from finance configuration', () => {
  assert.match(page, /requireStaff/);
  assert.match(financePage, /\/admin\/arus-kas/);
  assert.match(client, /Terapkan filter/);
});

test('cashflow UI displays reversals, pending, and legacy ledger warnings', () => {
  assert.match(client, /Pembatalan \/ reversal/);
  assert.match(client, /Menunggu verifikasi/);
  assert.match(client, /legacyVerifiedWithoutLedger/);
});
