import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'scripts/qa/validate-schema-integrity.mjs');
const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });

test('Schema integrity audit parses the current Prisma schema and migration history', () => {
  const result = run();
  assert.equal(result.status, 0, result.stderr + result.stdout);
  assert.match(result.stdout, /Parsed \d+ models and \d+ enums/);
  assert.match(result.stdout, /Schema integrity: PASS/);
});

test('Schema integrity audit checks PostgreSQL migration provider and active migration folders', () => {
  const result = run();
  assert.match(result.stdout, /Migration provider lock is PostgreSQL/);
  assert.match(result.stdout, /Checked \d+ active migration directories/);
});

test('Baseline SQL coverage mode rejects missing SQL files', () => {
  const result = run('--baseline', 'does-not-exist.sql');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Baseline SQL not found/);
});

test('Baseline SQL coverage mode requires every Prisma model table and enum', () => {
  const tmp = path.join(root, 'tests/qa/.build22-incomplete-baseline.sql');
  fs.writeFileSync(tmp, 'CREATE TYPE "OnlyOne" AS ENUM (\'A\'); CREATE TABLE "User" ("id" TEXT);');
  try {
    const result = run('--baseline', tmp);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /does not create model table/);
    assert.match(result.stderr, /does not create enum type/);
  } finally { fs.rmSync(tmp, { force: true }); }
});

test('BUILD 22 QA commands are registered', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['qa:schema'], 'node scripts/qa/validate-schema-integrity.mjs');
  assert.equal(pkg.scripts['qa:baseline'], 'node scripts/qa/validate-schema-integrity.mjs --baseline');
});
