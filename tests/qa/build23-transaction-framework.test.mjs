import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'scripts/qa/test-postgres-transactions.mjs');
const run = (env = {}, ...args) => spawnSync(process.execPath, [script, ...args], {
  cwd: root, encoding: 'utf8', env: { ...process.env, ...env },
});

test('BUILD 23 transaction harness provides help without requiring a database', () => {
  const result = run({}, '--help');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /disposable \*_test or \*_qa database/);
});

test('BUILD 23 refuses to run without explicit database test opt-in', () => {
  const result = run({ DATABASE_URL: 'postgresql://user:pass@localhost/sikeu_spmb_test' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /SPMB_QA_ALLOW_DATABASE_TESTS=1/);
});

test('BUILD 23 refuses production-like database names even with opt-in', () => {
  const result = run({
    DATABASE_URL: 'postgresql://user:pass@localhost/spmb_production_test',
    SPMB_QA_ALLOW_DATABASE_TESTS: '1',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /tampak seperti database produksi/);
});

test('BUILD 23 refuses databases without test or qa marker', () => {
  const result = run({
    DATABASE_URL: 'postgresql://user:pass@localhost/spmb_school',
    SPMB_QA_ALLOW_DATABASE_TESTS: '1',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /tidak memiliki penanda test\/qa/);
});

test('Transaction harness covers rollback, commit, unique and foreign-key constraints', () => {
  const source = fs.readFileSync(script, 'utf8');
  for (const marker of ['SPMB_QA_EXPECTED_ROLLBACK', 'CREATE TABLE', 'UNIQUE', 'REFERENCES', 'to_regclass', 'DROP TABLE IF EXISTS']) {
    assert.ok(source.includes(marker), `Missing transaction scenario marker: ${marker}`);
  }
});

test('BUILD 23 QA command is registered and remains separate from static tests', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['qa:db:transactions'], 'node scripts/qa/test-postgres-transactions.mjs');
  assert.equal(pkg.scripts['test:all'], 'node --test tests/qa/*.test.mjs');
});
