import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const script = path.join(root, 'scripts/setup/bootstrap.mjs');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const run = (args = []) => spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8' });

test('BUILD 37 provides a read-only installation doctor', () => {
  const r = run(['doctor']);
  assert.match(r.stdout, /INSTALLATION DOCTOR \(READ-ONLY\)/);
  assert.match(r.stdout, /Mode doctor tidak mengubah file/);
  assert.ok([0, 2].includes(r.status));
});

test('BUILD 37 help documents the guided bootstrap sequence', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Lockfile -> npm ci -> Prisma validate\/generate -> baseline preview/);
  assert.match(r.stdout, /Tidak menjalankan migrate deploy/);
});

test('BUILD 37 package scripts expose doctor and bootstrap commands', () => {
  assert.equal(pkg.scripts['setup:doctor'], 'node scripts/setup/bootstrap.mjs doctor');
  assert.equal(pkg.scripts['setup:bootstrap'], 'node scripts/setup/bootstrap.mjs bootstrap');
});

test('BUILD 37 bootstrap uses npm ci and never calls migrate deploy', () => {
  const source = fs.readFileSync(script, 'utf8');
  assert.match(source, /dependencies\.mjs', 'install'/);
  assert.match(source, /db:validate/);
  assert.match(source, /db:generate/);
  assert.match(source, /create-baseline\.mjs/);
  assert.doesNotMatch(source, /run\([^\n]*['"](?:migrate\s+deploy|db:deploy)['"]/);
});

test('BUILD 37 Prisma checks override database URLs with loopback-only validation URLs', () => {
  const source = fs.readFileSync(script, 'utf8');
  assert.match(source, /127\.0\.0\.1:5432\/spmb_validation_only/);
  assert.match(source, /DATABASE_URL: safeDb, DIRECT_URL: safeDb/);
});

test('BUILD 37 does not invoke npx or silently download a Prisma CLI', () => {
  const source = fs.readFileSync(script, 'utf8');
  assert.doesNotMatch(source, /\bnpx\b/);
  assert.match(source, /fs\.existsSync\(prismaCli\)/);
});
