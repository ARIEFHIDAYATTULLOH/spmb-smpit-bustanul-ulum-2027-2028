import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const script = (name) => path.join(root, 'scripts/db', name);
const run = (name, env = {}, args = []) => spawnSync(process.execPath, [script(name), ...args], {
  cwd: root, env: { ...process.env, DATABASE_URL: '', DIRECT_URL: '', ...env }, encoding: 'utf8',
});

test('BUILD 32 baseline validator requires an explicit SQL path', () => {
  const r = run('validate-baseline.mjs');
  assert.equal(r.status, 2);
  assert.match(r.stdout, /Usage:/);
});

test('BUILD 32 baseline validator help is database-independent', () => {
  const r = run('validate-baseline.mjs', {}, ['--help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Does not connect/);
});

test('BUILD 32 PostgreSQL preflight refuses missing credentials', () => {
  const r = run('postgres-preflight.mjs');
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /DATABASE_URL belum diatur/);
});

test('BUILD 32 PostgreSQL preflight requires test or QA database names', () => {
  const r = run('postgres-preflight.mjs', {
    DATABASE_URL: 'postgresql://user:secret@db.example.com/app_main',
    DIRECT_URL: 'postgresql://user:secret@db.example.com/app_main',
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\*_test atau \*_qa/);
});

test('BUILD 32 PostgreSQL preflight rejects production-like database names', () => {
  const r = run('postgres-preflight.mjs', {
    DATABASE_URL: 'postgresql://user:secret@db.example.com/app_production_test',
    DIRECT_URL: 'postgresql://user:secret@db.example.com/app_production_test',
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /terlihat seperti database produksi/);
});

test('BUILD 32 PostgreSQL preflight requires pooled and direct URLs to target same QA database', () => {
  const r = run('postgres-preflight.mjs', {
    DATABASE_URL: 'postgresql://user:secret@pool.example.com/spmb_test',
    DIRECT_URL: 'postgresql://user:secret@direct.example.com/other_qa',
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /nama database QA yang sama/);
});

test('BUILD 32 successful PostgreSQL preflight redacts credentials and does not connect', () => {
  const r = run('postgres-preflight.mjs', {
    DATABASE_URL: 'postgresql://qa_user:supersecret@pool.example.com:6543/spmb_test',
    DIRECT_URL: 'postgresql://qa_user:supersecret@direct.example.com:5432/spmb_test',
  });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /POSTGRES_PREFLIGHT_PASS/);
  assert.match(r.stdout, /Credentials: \[REDACTED\]/);
  assert.doesNotMatch(r.stdout, /supersecret|qa_user/);
  assert.match(r.stdout, /no network connection was opened/);
});

test('BUILD 32 commands and safety guide are registered', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.match(pkg.scripts['qa:baseline:validate'], /validate-baseline/);
  assert.match(pkg.scripts['qa:postgres:preflight'], /postgres-preflight/);
  const guide = fs.readFileSync(path.join(root, 'docs/BUILD-32-DATABASE-BASELINE-POSTGRES-QA.md'), 'utf8');
  assert.match(guide, /db:deploy/);
  assert.match(guide, /disposable/);
});
