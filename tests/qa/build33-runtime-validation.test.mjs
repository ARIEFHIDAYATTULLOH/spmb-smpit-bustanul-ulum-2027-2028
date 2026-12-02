import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const script = path.join(root, 'scripts/setup/runtime-validation.mjs');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const run = (mode) => spawnSync(process.execPath, [script, mode], { cwd: root, encoding: 'utf8' });

test('BUILD 33 runtime checker supports help without dependencies', () => {
  const r = run('--help');
  assert.equal(r.status, 0);
  assert.match(r.stdout, /does not connect to PostgreSQL/i);
});

test('BUILD 33 runtime checker reports missing lockfile/dependencies safely', () => {
  const r = run('check');
  assert.ok([0, 2].includes(r.status));
  assert.match(r.stdout, /package-lock\.json/);
  assert.match(r.stdout, /node_modules/);
  assert.doesNotMatch(r.stdout, /validation-only@|PASSWORD|SECRET/i);
});

test('BUILD 33 Prisma runtime mode refuses to run without local Prisma CLI', () => {
  const r = run('prisma');
  if (!fs.existsSync(path.join(root, 'node_modules/.bin', process.platform === 'win32' ? 'prisma.cmd' : 'prisma'))) {
    assert.equal(r.status, 2);
    assert.match(r.stderr, /Prisma CLI tidak ditemukan/);
  }
});

test('BUILD 33 Prisma mode uses a loopback validation-only URL and never forwards configured DB URLs', () => {
  const source = fs.readFileSync(script, 'utf8');
  assert.match(source, /127\.0\.0\.1:5432\/spmb_validation_only/);
  assert.match(source, /DATABASE_URL: safeDb/);
  assert.match(source, /DIRECT_URL: safeDb/);
  assert.match(source, /does not connect to PostgreSQL/);
});

test('BUILD 33 registers dependency and Prisma runtime commands', () => {
  assert.match(pkg.scripts['setup:runtime'], /runtime-validation\.mjs check/);
  assert.match(pkg.scripts['setup:prisma'], /runtime-validation\.mjs prisma/);
});
