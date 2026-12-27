import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const api = fs.readFileSync('src/app/api/admin/finance/reports/export/route.ts', 'utf8');
const client = fs.readFileSync('src/app/admin/laporan-keuangan/report-client.tsx', 'utf8');
const page = fs.readFileSync('src/app/admin/laporan-keuangan/page.tsx', 'utf8');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

test('BUILD 27 export endpoint is protected by report module permission and staff role', () => {
  assert.match(api, /authorizeApiModule\('REPORTS', 'VIEW'\)/);
  assert.match(api, /getCurrentStaff\(\)/);
  assert.match(api, /403/);
});

test('BUILD 27 export validates WIB date range and caps exports at 20,000 rows', () => {
  assert.match(api, /isRealDate/);
  assert.match(api, /Date\.UTC/);
  assert.match(api, /366 \* 3 \* 86400000/);
  assert.match(api, /take: 20000/);
  assert.match(api, /status: 413/);
});

test('BUILD 27 workbook contains summary, ledger, and payment detail sheets', () => {
  assert.match(api, /addWorksheet\('Ringkasan'\)/);
  assert.match(api, /addWorksheet\('Buku Besar'\)/);
  assert.match(api, /addWorksheet\('Transaksi Pembayaran'\)/);
  assert.match(api, /financeLedgerEntry\.findMany/);
});

test('BUILD 27 export uses ExcelJS already declared by project', () => {
  assert.match(api, /import ExcelJS from 'exceljs'/);
  assert.ok(pkg.dependencies?.exceljs || pkg.devDependencies?.exceljs);
});

test('BUILD 27 report UI exposes date-filtered Excel export', () => {
  assert.match(client, /Unduh Excel/);
  assert.match(client, /reports\/export\?from=/);
  assert.match(page, /Laporan keuangan/);
});
