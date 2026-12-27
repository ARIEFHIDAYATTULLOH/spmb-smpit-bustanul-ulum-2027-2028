import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

test('public /cek-status page replaces BUILD 01 placeholder and uses registration-status API', () => {
  const page = read('src/app/cek-status/page.tsx');
  const lookup = read('src/app/cek-status/lookup.tsx');
  const api = read('src/app/api/public/registration-status/route.ts');

  assert.doesNotMatch(page, /BUILD 01|belum dapat diperiksa/i);
  assert.match(page, /StatusLookup/);
  assert.match(lookup, /\/api\/public\/registration-status/);
  assert.match(api, /hashToken\(accessCode\)/);
  assert.match(api, /no-store/);
});

test('storage default is Cloudflare R2 and Google Drive provider is resolved lazily', () => {
  const storageIndex = read('src/lib/storage/index.ts');
  const schema = read('prisma/schema.prisma');
  const migration = read('prisma/migrations/20261227000000_r2_storage_defaults/migration.sql');

  assert.match(storageIndex, /process\.env\.SPMB_STORAGE_PROVIDER\?\.trim\(\)\s*\|\|\s*'R2'/);
  assert.doesNotMatch(storageIndex, /const storageRegistry = createStorageProviderRegistry/);
  assert.match(schema, /storageProvider\s+StorageProvider\s+@default\(R2\)/);
  assert.match(schema, /proofStorageProvider\s+StorageProvider\s+@default\(R2\)/);
  assert.match(migration, /SET DEFAULT 'R2'/);
});

test('admin API routes do not call requireStaff() redirect helper', () => {
  const adminApiRoot = path.join(root, 'src/app/api/admin');
  const offenders = [];

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'route.ts' && /\brequireStaff\s*\(/.test(fs.readFileSync(full, 'utf8'))) {
        offenders.push(path.relative(root, full));
      }
    }
  }

  walk(adminApiRoot);
  assert.deepEqual(offenders, []);
});

test('health endpoint wraps getDb() inside try/catch and receipt header is properly quoted', () => {
  const health = read('src/app/api/health/route.ts');
  const receipt = read('src/app/api/admin/finance/payments/[paymentId]/receipt/route.ts');
  const login = read('src/app/api/auth/login/route.ts');

  assert.match(health, /try\s*\{[\s\S]*await getDb\(\)/);
  assert.match(receipt, /filename="\$\{safeReceiptNumber\}\.pdf"/);
  assert.match(login, /ip !== 'unknown'/);
  assert.match(login, /DUMMY_PASSWORD_HASH/);
});

test('PDF routes use Workers-native pdf-lib without pdfkit, sensitive routes set no-store, and staff permissions reject duplicates', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.dependencies['pdf-lib']);
  assert.equal(pkg.dependencies.pdfkit, undefined);

  for (const rel of [
    'src/app/api/admin/finance/assessment/[registrationNumber]/invoice/route.ts',
    'src/app/api/admin/finance/payments/[paymentId]/receipt/route.ts',
    'src/app/api/admin/dashboard/export/pdf/route.ts',
  ]) {
    const src = read(rel);
    assert.match(src, /SimplePdfBuilder/);
    assert.doesNotMatch(src, /pdfkit/);
  }

  for (const rel of [
    'src/app/api/registrations/route.ts',
    'src/app/api/public/selection-result/route.ts',
    'src/app/api/public/re-registration/route.ts',
    'src/app/api/admin/security/sessions/route.ts',
    'src/app/api/admin/staff/route.ts',
  ]) {
    assert.match(read(rel), /private, no-store, max-age=0/);
  }

  assert.match(read('src/app/api/admin/staff/route.ts'), /Modul izin tidak boleh duplikat/);
  assert.match(read('src/app/api/admin/staff/[userId]/route.ts'), /Modul izin tidak boleh duplikat/);
});
