import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const api = fs.readFileSync('src/app/api/admin/audit-logs/route.ts', 'utf8');
const legacyApi = fs.readFileSync('src/app/api/admin/staff/activity/route.ts', 'utf8');
const auditWriter = fs.readFileSync('src/lib/auth/audit.ts', 'utf8');
const redaction = fs.readFileSync('src/lib/auth/audit-redaction.ts', 'utf8');
const page = fs.readFileSync('src/app/admin/aktivitas/page.tsx', 'utf8');
const client = fs.readFileSync('src/app/admin/aktivitas/review.tsx', 'utf8');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));

test('BUILD 28 audit review API requires AUDIT_LOG permission and administrator role', () => {
  assert.match(api, /authorizeApiModule\('AUDIT_LOG', 'VIEW'\)/);
  assert.match(api, /SUPER_ADMIN', 'ADMIN/);
  assert.match(api, /status: 403/);
});

test('BUILD 28 audit review supports validated WIB date filters and bounded pagination', () => {
  assert.match(api, /parseDate\(/);
  assert.match(api, /23:59:59\.999/);
  assert.match(api, /pageSize = Math\.max\(10, Math\.min\(100/);
  assert.match(api, /skip: \(page - 1\) \* pageSize/);
  assert.match(api, /take: pageSize/);
});

test('BUILD 28 audit payload sanitizer masks credentials and direct identifiers', () => {
  assert.match(redaction, /password\|passphrase\|token\|secret/);
  assert.match(redaction, /nik\|nisn\|phone/);
  assert.match(auditWriter, /sanitizeAuditPayload\(input\.beforeData\)/);
  assert.match(auditWriter, /sanitizeAuditPayload\(input\.afterData\)/);
});

test('BUILD 28 legacy activity endpoint also redacts payloads', () => {
  assert.match(legacyApi, /sanitizeAuditPayload\(log\.beforeData\)/);
  assert.match(legacyApi, /sanitizeAuditPayload\(log\.afterData\)/);
  assert.match(legacyApi, /no-store/);
});

test('BUILD 28 audit review UI provides filters, details, and pagination', () => {
  assert.match(page, /Audit aktivitas/);
  assert.match(client, /Terapkan filter/);
  assert.match(client, /Data sebelum/);
  assert.match(client, /Data sesudah/);
  assert.match(client, /Berikutnya/);
});

test('BUILD 28 audit review is read-only and package QA command is registered', () => {
  assert.doesNotMatch(api, /auditLog\.(create|update|delete|upsert)/);
  assert.ok(pkg.scripts?.['qa:audit-review']);
});
