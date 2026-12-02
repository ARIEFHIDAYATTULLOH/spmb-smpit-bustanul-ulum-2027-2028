import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const script = path.join(root, 'scripts/db/postgres-migration-gate.mjs');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

const baseEnv = { ...process.env };

for (const key of Object.keys(baseEnv)) {
  if (
    key === 'DATABASE_URL' ||
    key === 'DIRECT_URL' ||
    key.startsWith('SPMB_QA_')
  ) {
    delete baseEnv[key];
  }
}

const qaUrl = 'postgresql://qa_user:qa_password@localhost:5432/spmb_qa';

const runAt = (scriptPath, args = [], env = {}, cwd = root) =>
  spawnSync(process.execPath, [scriptPath, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...baseEnv, ...env },
  });

const run = (args = [], env = {}) => runAt(script, args, env);

test('BUILD 39 migration gate help documents read-only and explicit execution modes', () => {
  const r = run(['--help']);

  assert.equal(r.status, 0);
  assert.match(r.stdout, /configuration-only check/);
  assert.match(r.stdout, /SPMB_QA_ALLOW_MIGRATIONS=1/);
});

test('BUILD 39 default mode accepts matching QA targets without connecting', () => {
  const r = run([], { DATABASE_URL: qaUrl, DIRECT_URL: qaUrl });

  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /POSTGRES_MIGRATION_GATE_CONFIG_PASS/);
  assert.match(r.stdout, /tidak ada koneksi database/);
});

test('BUILD 39 rejects missing credentials before any connection', () => {
  const r = run();

  assert.equal(r.status, 2);
  assert.match(r.stderr, /DATABASE_URL belum diatur/);
});

test('BUILD 39 rejects production-like database names', () => {
  const prod = 'postgresql://u:p@localhost:5432/spmb_production';
  const r = run([], { DATABASE_URL: prod, DIRECT_URL: prod });

  assert.equal(r.status, 2);
  assert.match(r.stderr, /penanda _test atau _qa|produksi/);
});

test('BUILD 39 rejects mismatched pooled and direct database targets', () => {
  const other = 'postgresql://u:p@localhost:5432/another_test';
  const r = run([], { DATABASE_URL: qaUrl, DIRECT_URL: other });

  assert.equal(r.status, 2);
  assert.match(r.stderr, /database QA yang sama/);
});

test('BUILD 39 refuses migration execution without explicit opt-in', () => {
  const r = run(['--execute'], {
    DATABASE_URL: qaUrl,
    DIRECT_URL: qaUrl,
  });

  assert.equal(r.status, 2);
  assert.match(r.stderr, /SPMB_QA_ALLOW_MIGRATIONS=1/);
});

test('BUILD 39 refuses execution when local Prisma CLI is absent', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'spmb-build39-'));

  try {
    const dbDir = path.join(tmp, 'scripts', 'db');
    const prismaDir = path.join(tmp, 'prisma');

    fs.mkdirSync(dbDir, { recursive: true });
    fs.mkdirSync(prismaDir, { recursive: true });

    const fixtureScript = path.join(dbDir, 'postgres-migration-gate.mjs');
    fs.copyFileSync(script, fixtureScript);

    fs.writeFileSync(
      path.join(prismaDir, 'schema.prisma'),
      'datasource db { provider = "postgresql" url = env("DATABASE_URL") }'
    );

    const r = runAt(
      fixtureScript,
      ['--execute'],
      {
        DATABASE_URL: qaUrl,
        DIRECT_URL: qaUrl,
        SPMB_QA_ALLOW_MIGRATIONS: '1',
      },
      tmp
    );

    assert.equal(r.status, 2, r.stderr);
    assert.match(r.stderr, /Prisma CLI lokal belum terpasang/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('BUILD 39 package scripts expose the guarded migration gate', () => {
  assert.equal(
    pkg.scripts['qa:postgres:migration-gate'],
    'node scripts/db/postgres-migration-gate.mjs'
  );
});

test('BUILD 39 execution is explicitly gated and invokes only local Prisma migrate deploy', () => {
  const source = fs.readFileSync(script, 'utf8');

  assert.match(source, /SPMB_QA_ALLOW_MIGRATIONS !== '1'/);
  assert.match(source, /node_modules\/prisma\/build\/index\.js/);
  assert.match(source, /'migrate', 'deploy'/);
  assert.doesNotMatch(source, /\bnpx\b/);
  assert.match(source, /validate-schema-integrity\.mjs', '--baseline'/);
});
