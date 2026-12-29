import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('BUILD 30 migration timestamps are unique, ordered, and all reviewed migrations remain present', () => {
  const dirs = fs.readdirSync(path.join(root, 'prisma/migrations'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  const expected = [
    '20261117000000_initial_baseline',
    '20261118092756_build43_2b_storage_metadata',
    '20261118150000_google_drive_storage_defaults',
    '20261227000000_r2_storage_defaults',
  ];
  const timestamps = dirs.map((name) => name.slice(0, 14));
  assert.equal(new Set(timestamps).size, timestamps.length);
  assert.deepEqual(dirs, expected, 'Migration history must retain the reviewed migrations in order');
  assert.ok(dirs.every((name) => fs.existsSync(path.join(root, 'prisma/migrations', name, 'migration.sql'))));
});

test('BUILD 30 pre-install audit is registered and documents strict mode', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['qa:preinstall'], 'node scripts/qa/preinstall-readiness.mjs');
  assert.match(read('scripts/qa/preinstall-readiness.mjs'), /--strict/);
  assert.match(read('docs/BUILD-30-PREINSTALL-READINESS.md'), /package-lock\.json/);
});

test('BUILD 30 pre-install audit runs without database credentials and does not deploy migrations', () => {
  const result = spawnSync(process.execPath, ['scripts/qa/preinstall-readiness.mjs'], {
    cwd: root, encoding: 'utf8', env: { ...process.env, DATABASE_URL: '', DIRECT_URL: '' }
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /SOURCE_PREFLIGHT_COMPLETE/);
  assert.match(result.stdout, /PostgreSQL connection: DATABASE_URL is not configured/);
  assert.doesNotMatch(read('scripts/qa/preinstall-readiness.mjs'), /migrate deploy|migrate reset/);
});

test('BUILD 30 setup guide explicitly blocks production use before runtime QA', () => {
  const doc = read('docs/BUILD-30-PREINSTALL-READINESS.md');
  assert.match(doc, /JANGAN digunakan untuk pendaftaran resmi/);
  assert.match(doc, /PostgreSQL QA/);
  assert.match(doc, /npm ci/);
  assert.match(doc, /backup/i);
});
