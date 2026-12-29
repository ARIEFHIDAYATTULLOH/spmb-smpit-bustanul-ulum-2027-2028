import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const run = (args = []) => spawnSync(process.execPath, ['scripts/db/baseline-readiness.mjs', ...args], {
  cwd: root, encoding: 'utf8', env: { ...process.env, DATABASE_URL: '', DIRECT_URL: '' },
});

test('BUILD 36 readiness reports current schema inventory and migration state without running Prisma', () => {
  const r = run();
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Prisma schema inventory: 33 model; 24 enum/);
  assert.match(r.stdout, /Incremental migration files: 4\/4 folders contain migration\.sql/);
  assert.match(r.stdout, /PostgreSQL migration provider/);
  assert.match(r.stdout, /Initial baseline state: Existing: 20261117000000_initial_baseline/);
  assert.match(r.stdout, /Result: REVIEW REQUIRED/);
  assert.match(r.stdout, /No Prisma CLI command, network request, database connection, or migration was executed/);
});

test('BUILD 36 strict readiness blocks when local CLI or lockfile is missing', () => {
  const r = run(['--strict']);
  if (!fs.existsSync(path.join(root, 'node_modules/prisma/build/index.js')) || !fs.existsSync(path.join(root, 'package-lock.json'))) {
    assert.equal(r.status, 3);
    assert.match(r.stdout, /NOT READY/);
  }
});

test('BUILD 36 baseline generator refuses network-assisted npx and has reviewed-apply guard', () => {
  const s = fs.readFileSync(path.join(root, 'scripts/db/create-baseline.mjs'), 'utf8');
  assert.match(s, /node_modules\/prisma\/build\/index\.js/);
  assert.match(s, /SPMB_BASELINE_APPLY_CONFIRM === 'I_HAVE_REVIEWED_AND_APPROVE_BASELINE'/);
  assert.match(s, /validate-baseline\.mjs/);
  assert.doesNotMatch(s, /spawnSync\(['"]npx/);
});

test('BUILD 36 package commands and safety documentation are registered', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['qa:baseline:readiness'], 'node scripts/db/baseline-readiness.mjs');
  const doc = fs.readFileSync(path.join(root, 'docs/BUILD-36-PRISMA-BASELINE-READINESS.md'), 'utf8');
  assert.match(doc, /SPMB_BASELINE_APPLY_CONFIRM/);
  assert.match(doc, /tidak mengubah database PostgreSQL/);
});
