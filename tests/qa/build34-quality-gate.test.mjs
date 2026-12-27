import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const script = path.join(root, 'scripts/qa/quality-gate.mjs');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const run = (mode) => spawnSync(process.execPath, [script, mode], { cwd: root, encoding: 'utf8' });

test('BUILD 34 quality gate help documents all stages and safety boundary', () => {
  const r = run('help');
  assert.equal(r.status, 0);
  assert.match(r.stdout, /typecheck\|lint\|build/);
  assert.match(r.stdout, /does not deploy migrations/i);
});

test('BUILD 34 quality gate rejects unknown modes', () => {
  const r = run('not-a-stage');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Mode tidak dikenal/);
});

test('BUILD 34 quality gate blocks safely when lockfile or dependencies are missing', () => {
  if (!fs.existsSync(path.join(root, 'package-lock.json')) || !fs.existsSync(path.join(root, 'node_modules'))) {
    const r = run('all');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /QUALITY_GATE_NOT_RUN/);
    assert.match(r.stdout, /package-lock\.json/);
    assert.match(r.stdout, /node_modules/);
  } else {
    const source = fs.readFileSync(script, 'utf8');
    assert.match(source, /QUALITY_GATE_NOT_RUN/);
    assert.match(source, /package-lock\.json/);
    assert.match(source, /node_modules/);
  }
});

test('BUILD 34 quality gate uses loopback-only Prisma URLs and does not invoke migrations', () => {
  const source = fs.readFileSync(script, 'utf8');
  assert.match(source, /127\.0\.0\.1:5432\/spmb_build34_validation/);
  assert.match(source, /DATABASE_URL: safeDb/);
  assert.match(source, /DIRECT_URL: safeDb/);
  assert.doesNotMatch(source, /migrate deploy|migrate dev/);
});

test('BUILD 34 registers all quality gate commands', () => {
  assert.match(pkg.scripts['qa:quality'], /quality-gate\.mjs all/);
  assert.match(pkg.scripts['qa:typecheck'], /quality-gate\.mjs typecheck/);
  assert.match(pkg.scripts['qa:lint'], /quality-gate\.mjs lint/);
  assert.match(pkg.scripts['qa:build'], /quality-gate\.mjs build/);
});
