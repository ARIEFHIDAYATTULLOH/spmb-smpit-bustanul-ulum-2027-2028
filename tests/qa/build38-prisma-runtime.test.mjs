import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const runtimePath = path.join(root, 'scripts/setup/prisma-runtime-verify.mjs');
const runtime = fs.readFileSync(runtimePath, 'utf8');
const baseline = fs.readFileSync(
  path.join(root, 'scripts/db/create-baseline.mjs'),
  'utf8'
);
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

test('BUILD 38 registers a standalone local Prisma runtime verification command', () => {
  assert.equal(
    pkg.scripts['setup:prisma:verify'],
    'node scripts/setup/prisma-runtime-verify.mjs'
  );
});

test('BUILD 38 runtime verifier uses the project-local Prisma CLI only', () => {
  assert.match(runtime, /node_modules\/prisma\/build\/index\.js/);
  assert.doesNotMatch(runtime, /\bnpx\b|npm\s+exec/);
});

test('BUILD 38 runtime verifier checks CLI, schema validation, and client generation', () => {
  assert.match(runtime, /\['--version'\]/);
  assert.match(runtime, /\['validate', '--schema', 'prisma\/schema\.prisma'\]/);
  assert.match(runtime, /\['generate', '--schema', 'prisma\/schema\.prisma'\]/);
});

test('BUILD 38 Prisma verification overrides DB URLs with loopback-only placeholders', () => {
  assert.match(runtime, /127\.0\.0\.1:5432\/spmb_validation_only/);
  assert.match(runtime, /DATABASE_URL: safeUrl, DIRECT_URL: safeUrl/);
});

test('BUILD 38 baseline preview supports persistent project-relative output', () => {
  assert.match(baseline, /--output <project-relative-file>/);
  assert.match(baseline, /path\.relative\(root, tempSql\)/);
  assert.match(baseline, /refusing to overwrite/);
});

test('BUILD 38 baseline output rejects traversal and missing output arguments', () => {
  assert.match(baseline, /--output requires a project-relative file path/);
  assert.match(baseline, /must resolve to a file inside the project directory/);
});

test('BUILD 38 baseline generation remains preview-only unless explicitly confirmed', () => {
  assert.match(baseline, /SPMB_BASELINE_APPLY_CONFIRM/);
  assert.match(baseline, /if \(!apply\)/);
  assert.match(baseline, /never connects to PostgreSQL|never connects to or modifies a database/i);
});

test('BUILD 38 local Prisma verifier blocks when local dependencies are absent', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spmb-build38-'));

  try {
    const setupDir = path.join(tmp, 'scripts', 'setup');
    fs.mkdirSync(setupDir, { recursive: true });

    const fixtureScript = path.join(setupDir, 'prisma-runtime-verify.mjs');
    fs.copyFileSync(runtimePath, fixtureScript);

    fs.writeFileSync(
      path.join(tmp, 'package.json'),
      JSON.stringify({
        dependencies: { '@prisma/client': '^6.19.3' },
        devDependencies: { prisma: '^6.19.3' },
      })
    );

    const r = spawnSync(process.execPath, [fixtureScript], {
      cwd: tmp,
      encoding: 'utf8',
      env: process.env,
    });

    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /PRISMA_RUNTIME_BLOCKED/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
