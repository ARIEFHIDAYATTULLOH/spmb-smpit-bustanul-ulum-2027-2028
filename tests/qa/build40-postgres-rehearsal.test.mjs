import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const script = path.join(root, 'scripts/db/postgres-rehearsal.mjs');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const clean = { ...process.env };

for (const key of Object.keys(clean)) {
  if (
    key === 'DATABASE_URL' ||
    key === 'DIRECT_URL' ||
    key.startsWith('SPMB_QA_')
  ) {
    delete clean[key];
  }
}

const qa = 'postgresql://qa_user:qa_password@localhost:5432/spmb_qa';

const runAt = (scriptPath, args = [], env = {}, cwd = root) =>
  spawnSync(process.execPath, [scriptPath, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...clean, ...env },
  });

const run = (args = [], env = {}) => runAt(script, args, env);

const targetEnv = {
  DATABASE_URL: qa,
  DIRECT_URL: qa,
  SPMB_QA_EXPECTED_DATABASE: 'spmb_qa',
};

test('BUILD 40 help describes offline, status-only, and guarded deploy modes', () => {
  const r = run(['--help']);

  assert.equal(r.status, 0);
  assert.match(r.stdout, /offline/);
  assert.match(r.stdout, /SPMB_QA_DATABASE_DISPOSABLE=1/);
});

test('BUILD 40 offline mode refuses absent database target without connecting', () => {
  const r = run();

  assert.equal(r.status, 2);
  assert.match(r.stderr, /DATABASE_URL belum diatur/);
});

test('BUILD 40 rejects production database target', () => {
  const prod = 'postgresql://u:p@localhost:5432/spmb_production';
  const r = run([], { DATABASE_URL: prod, DIRECT_URL: prod });

  assert.equal(r.status, 2);
  assert.match(r.stderr, /database \*_test atau \*_qa|produksi/);
});

test('BUILD 40 rejects mismatched pooled and direct database names', () => {
  const r = run([], {
    DATABASE_URL: qa,
    DIRECT_URL: 'postgresql://u:p@localhost:5432/other_qa',
  });

  assert.equal(r.status, 2);
  assert.match(r.stderr, /database QA yang sama/);
});

test('BUILD 40 rejects mismatched pooled and direct hosts', () => {
  const r = run([], {
    DATABASE_URL: qa,
    DIRECT_URL: 'postgresql://u:p@remote:5432/spmb_qa',
  });

  assert.equal(r.status, 2);
  assert.match(r.stderr, /Host DATABASE_URL dan DIRECT_URL berbeda/);
});

test('BUILD 40 rejects --connect without exact expected database confirmation', () => {
  const r = run(['--connect'], {
    DATABASE_URL: qa,
    DIRECT_URL: qa,
    SPMB_QA_ALLOW_CONNECTION: '1',
  });

  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /SPMB_QA_EXPECTED_DATABASE/);
});

test('BUILD 40 rejects deploy without migration opt-in', () => {
  const r = run(['--deploy'], {
    ...targetEnv,
    SPMB_QA_DATABASE_DISPOSABLE: '1',
  });

  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /SPMB_QA_ALLOW_MIGRATIONS/);
});

test('BUILD 40 rejects deploy without disposable database confirmation', () => {
  const r = run(['--deploy'], {
    ...targetEnv,
    SPMB_QA_ALLOW_MIGRATIONS: '1',
  });

  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /SPMB_QA_DATABASE_DISPOSABLE/);
});

test('BUILD 40 rejects simultaneous --connect and --deploy', () => {
  const r = run(['--connect', '--deploy'], { ...targetEnv });

  assert.equal(r.status, 2);
  assert.match(r.stderr, /Gunakan --deploy saja/);
});

test('BUILD 40 deployment blocks before connection when local Prisma CLI is absent', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spmb-build40-'));

  try {
    const dbDir = path.join(tmp, 'scripts', 'db');
    const prismaDir = path.join(tmp, 'prisma');
    const migrationsDir = path.join(prismaDir, 'migrations');
    const baselineDir = path.join(
      migrationsDir,
      '20261117000000_initial_baseline'
    );

    fs.mkdirSync(dbDir, { recursive: true });
    fs.mkdirSync(baselineDir, { recursive: true });

    const fixtureScript = path.join(dbDir, 'postgres-rehearsal.mjs');
    fs.copyFileSync(script, fixtureScript);

    fs.writeFileSync(
      path.join(prismaDir, 'schema.prisma'),
      'datasource db { provider = "postgresql" url = env("DATABASE_URL") }'
    );

    fs.writeFileSync(
      path.join(migrationsDir, 'migration_lock.toml'),
      'provider = "postgresql"\n'
    );

    fs.writeFileSync(
      path.join(baselineDir, 'migration.sql'),
      'CREATE TYPE "FixtureStatus" AS ENUM (\'ACTIVE\');\nCREATE TABLE "Fixture" ("id" TEXT NOT NULL);\n'
    );

    const r = runAt(
      fixtureScript,
      ['--deploy'],
      {
        ...targetEnv,
        SPMB_QA_ALLOW_MIGRATIONS: '1',
        SPMB_QA_DATABASE_DISPOSABLE: '1',
      },
      tmp
    );

    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /Prisma CLI lokal belum terpasang/);
    assert.doesNotMatch(r.stderr, /P1000|migrate status gagal/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('BUILD 40 package script exposes the PostgreSQL rehearsal', () => {
  assert.equal(
    pkg.scripts['qa:postgres:rehearsal'],
    'node scripts/db/postgres-rehearsal.mjs'
  );
});

test('BUILD 40 only permits local Prisma status and deploy commands', () => {
  const source = fs.readFileSync(script, 'utf8');

  assert.match(source, /SPMB_QA_ALLOW_CONNECTION/);
  assert.match(source, /SPMB_QA_ALLOW_MIGRATIONS/);
  assert.match(source, /SPMB_QA_DATABASE_DISPOSABLE/);
  assert.match(source, /SPMB_QA_EXPECTED_DATABASE/);
  assert.match(source, /'migrate', 'status'/);
  assert.match(source, /'migrate', 'deploy'/);
  assert.doesNotMatch(source, /\bnpx\b/);
});
