import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const api = fs.readFileSync('src/app/api/admin/workflow/overview/route.ts', 'utf8');
const client = fs.readFileSync('src/app/admin/dashboard/workflow-overview.tsx', 'utf8');
const dashboard = fs.readFileSync('src/app/admin/dashboard/page.tsx', 'utf8');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

test('BUILD 29 workflow overview is protected by DASHBOARD VIEW and staff role checks', () => {
  assert.match(api, /authorizeApiModule\('DASHBOARD', 'VIEW'\)/);
  assert.match(api, /getCurrentStaff\(\)/);
  assert.match(api, /allowedRoles\.includes/);
  assert.match(api, /status: 403/);
});

test('BUILD 29 selects active academic year and validates requested year', () => {
  assert.match(api, /isActive/);
  assert.match(api, /years\.find\(\(year\) => year\.isActive\)/);
  assert.match(api, /Tahun pelajaran tidak ditemukan/);
  assert.match(api, /status: 400/);
});

test('BUILD 29 aggregates all six operational workflow stages', () => {
  for (const model of ['registration', 'applicantDocument', 'selectionComponent', 'selectionScore', 'selectionResult', 'reRegistration', 'feeAssessment', 'paymentTransaction']) {
    assert.match(api, new RegExp(`prisma\\.${model}\\.`));
  }
  for (const stage of ['Pendaftaran', 'Verifikasi dokumen', 'Seleksi', 'Pengumuman', 'Keuangan', 'Daftar ulang']) assert.ok(api.includes(stage));
});

test('BUILD 29 detects ledger gaps and missing accepted-applicant re-registration records', () => {
  assert.match(api, /PAYMENT_LEDGER_MISSING/);
  assert.match(api, /PAYMENT_REVERSAL_MISSING/);
  assert.match(api, /REREGISTRATION_MISSING/);
  assert.match(api, /ledgerEntries: \{ none:/);
});

test('BUILD 29 response contains counts only, no applicant PII selection, and no-store caching', () => {
  assert.match(api, /Counts only/);
  assert.match(api, /Cache-Control': 'no-store'/);
  assert.doesNotMatch(api, /applicant:\s*\{\s*select:\s*\{\s*(fullName|nik|nisn|phone)/);
});

test('BUILD 29 dashboard renders workflow stages, warnings, refresh, and module links', () => {
  assert.match(client, /Pusat kendali proses SPMB/);
  assert.match(client, /Peringatan integrasi/);
  assert.match(client, /Perbarui/);
  for (const path of ['/admin/pendaftar', '/admin/seleksi', '/admin/hasil-seleksi', '/admin/keuangan', '/admin/daftar-ulang']) assert.ok(client.includes(path));
  assert.match(dashboard, /<WorkflowOverview \/>/);
});

test('BUILD 29 workflow QA command is registered', () => {
  assert.ok(pkg.scripts?.['qa:workflow']);
  assert.match(pkg.scripts['qa:workflow'], /build29-workflow-integration/);
});
