import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const script = fs.readFileSync(path.join(root, 'scripts/setup/windows-install-test.ps1'), 'utf8');
const guide = fs.readFileSync(path.join(root, 'docs/BUILD-41-WINDOWS-INSTALLATION-HANDOFF.md'), 'utf8');

test('BUILD 41 registers three Windows handoff commands', () => {
  assert.match(pkg.scripts['setup:windows:doctor'], /-Mode Doctor/);
  assert.match(pkg.scripts['setup:windows:bootstrap'], /-Mode Bootstrap/);
  assert.match(pkg.scripts['setup:windows:verify'], /-Mode Verify/);
});

test('Windows doctor checks platform and minimum Node/npm versions', () => {
  assert.match(script, /Win32NT/);
  assert.match(script, /nodeMajor -lt 22/);
  assert.match(script, /npmMajor -lt 10/);
});

test('Windows doctor reports lockfile, node_modules, and local Prisma CLI', () => {
  assert.match(script, /package-lock\.json/);
  assert.match(script, /node_modules/);
  assert.match(script, /node_modules\/prisma\/build\/index\.js/);
});

test('Bootstrap delegates to guarded setup:bootstrap only', () => {
  assert.match(script, /setup:bootstrap/);
  assert.match(script, /Bootstrap tidak menjalankan migrasi PostgreSQL/);
});

test('Verify runs Prisma, schema, preinstall, tests, auth audit, and quality gate', () => {
  for (const name of ['setup:prisma:verify','qa:schema','qa:preinstall','test:all','qa:auth-audit','qa:quality']) {
    assert.ok(script.includes(name), `Missing verification stage ${name}`);
  }
});

test('Windows handoff script never invokes database deployment or reset commands', () => {
  assert.doesNotMatch(script, /migrate\s+deploy|migrate\s+reset|db:deploy|db:migrate/);
});

test('Installation guide documents QA-only database and no real applicant data', () => {
  assert.match(guide, /database PostgreSQL kosong dan disposable/);
  assert.match(guide, /data dummy/);
  assert.match(guide, /jangan mengirim `\.env` atau password ke chat dan jangan commit/i);
});

test('Installation guide defines pass criteria and explicitly separates static QA from production readiness', () => {
  assert.match(guide, /Kriteria lulus instalasi uji/);
  assert.match(guide, /tidak sama dengan kelulusan integrasi database/);
});
