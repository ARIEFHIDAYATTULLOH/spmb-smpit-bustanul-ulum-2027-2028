import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('PostgreSQL migration provider lock is committed', () => {
  assert.match(read('prisma/migrations/migration_lock.toml'), /provider\s*=\s*"postgresql"/);
});

test('Database QA script validates schema and checks migration status without applying changes', () => {
  const script = read('scripts/qa/check-database.mjs');
  assert.match(script, /DATABASE_URL/);
  assert.match(script, /DIRECT_URL/);
  assert.match(script, /\['validate'\]/);
  assert.match(script, /\['migrate', 'status'\]/);
  assert.doesNotMatch(script, /migrate', 'deploy|migrate', 'dev/);
});

test('HTTP smoke script targets only public read-only routes', () => {
  const script = read('scripts/qa/smoke-http.mjs');
  for (const route of ['/api/health', '/api/registrations/options', '/', '/persyaratan', '/jadwal', '/hasil-seleksi']) assert.ok(script.includes(route));
  assert.doesNotMatch(script, /method:\s*['"]POST|method:\s*['"]DELETE/);
});

test('Health endpoint reports database connectivity and degraded state', () => {
  const source = read('src/app/api/health/route.ts');
  assert.match(source, /prisma\.\$queryRaw`SELECT 1`/);
  assert.match(source, /database:\s*'connected'/);
  assert.match(source, /database:\s*'unavailable'/);
  assert.match(source, /status:\s*'degraded'/);
});

test('Public result lookup validates registration number and NISN', () => {
  const source = read('src/app/api/public/selection-result/route.ts');
  assert.match(source, /registrationNumber:\s*z\.string\(\)/);
  assert.match(source, /nisn:\s*z\.string\(\)\.trim\(\)\.regex\(\/\^\\d\{10\}\$\//);
  assert.match(source, /publishedAt/);
});

test('Re-registration endpoint requires an access code and published accepted result', () => {
  const source = read('src/app/api/public/re-registration/route.ts');
  assert.match(source, /accessCode:\s*z\.string\(\)/);
  assert.match(source, /status !== 'ACCEPTED'/);
  assert.match(source, /hashToken\(accessCode\)/);
});

test('Database and HTTP QA commands are exposed in package scripts', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['qa:db'], 'node scripts/qa/check-database.mjs');
  assert.equal(pkg.scripts['qa:http'], 'node scripts/qa/smoke-http.mjs');
  assert.equal(pkg.scripts['test:all'], 'node --test tests/qa/*.test.mjs');
});

test('Integration test guide documents external dependencies and safe test order', () => {
  const guide = read('docs/BUILD-20-INTEGRATION-TESTING.md');
  assert.match(guide, /database PostgreSQL khusus test\/staging/i);
  assert.match(guide, /R2/i);
  assert.match(guide, /jangan gunakan database produksi/i);
  assert.match(guide, /baseline migration/i);
});
