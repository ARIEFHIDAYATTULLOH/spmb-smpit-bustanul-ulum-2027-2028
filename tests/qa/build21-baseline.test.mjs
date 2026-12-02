import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('Baseline generator derives SQL from the checked-in Prisma schema', () => {
  const script = read('scripts/db/create-baseline.mjs');
  assert.match(script, /'migrate', 'diff', '--from-empty'/);
  assert.match(script, /'--to-schema-datamodel', 'prisma\/schema\.prisma'/);
  assert.match(script, /'--script'/);
  assert.match(script, /node_modules\/prisma\/build\/index\.js/);
  assert.match(script, /will not invoke npx or download packages/);
});

test('Baseline generator defaults to preview and requires explicit apply flag', () => {
  const script = read('scripts/db/create-baseline.mjs');
  assert.match(script, /const apply = process\.argv\.includes\('--apply'\)/);
  assert.match(script, /if \(!apply\)/);
  assert.match(script, /BASELINE_PREVIEW_READY/);
  assert.match(script, /SPMB_BASELINE_APPLY_CONFIRM/);
});

test('Baseline apply archives old migration folders and preserves migration lock', () => {
  const script = read('scripts/db/create-baseline.mjs');
  assert.match(script, /docs\/legacy-migrations\/BUILD-20-incremental/);
  assert.match(script, /Keep migration_lock\.toml/);
  assert.match(script, /migrationFiles/);
});

test('Baseline generator never deploys or resets a database', () => {
  const script = read('scripts/db/create-baseline.mjs');
  assert.doesNotMatch(script, /migrate', 'deploy|migrate', 'reset|\$executeRaw|DATABASE_URL/);
  assert.match(script, /never connects to or modifies a database/i);
});

test('Baseline commands and safety documentation are present', () => {
  const pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.scripts['db:baseline:preview'], 'node scripts/db/create-baseline.mjs');
  assert.equal(pkg.scripts['db:baseline:apply'], 'node scripts/db/create-baseline.mjs --apply');
  const doc = read('docs/BUILD-21-DATABASE-BASELINE.md');
  assert.match(doc, /belum pernah ada deployment/i);
  assert.match(doc, /database test\/staging kosong/i);
});
