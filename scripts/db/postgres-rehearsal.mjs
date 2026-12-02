#!/usr/bin/env node
/**
 * PostgreSQL migration rehearsal. Default mode is offline/read-only configuration audit.
 * --connect runs only `prisma migrate status`; --deploy is an explicitly guarded QA operation.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const schema = path.join(root, 'prisma/schema.prisma');
const lock = path.join(root, 'prisma/migrations/migration_lock.toml');
const baseline = path.join(root, 'prisma/migrations/20261117000000_initial_baseline/migration.sql');
const cli = path.join(root, 'node_modules/prisma/build/index.js');
const connect = process.argv.includes('--connect');
const deploy = process.argv.includes('--deploy');

function stop(message, code = 2) {
  console.error(`POSTGRES_REHEARSAL_BLOCKED: ${message}`);
  process.exit(code);
}
function readTarget(name) {
  const raw = process.env[name];
  if (!raw) stop(`${name} belum diatur.`);
  let url;
  try { url = new URL(raw); } catch { stop(`${name} bukan URL valid.`); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) stop(`${name} harus PostgreSQL.`);
  const database = decodeURIComponent(url.pathname.replace(/^\//, '')).toLowerCase();
  if (!database || !/(^|[_-])(test|qa)([_-]|$)/i.test(database)) stop(`${name} harus menunjuk database *_test atau *_qa.`);
  if (/(prod|production|live|utama)/i.test(database)) stop(`${name} menyerupai database produksi.`);
  if (!url.hostname) stop(`${name} tidak memiliki hostname.`);
  return { database, host: url.hostname, port: url.port || '5432' };
}

function prisma(args, options = {}) {
  const result = spawnSync(
    process.execPath,
    [cli, ...args, '--schema', schema],
    {
      cwd: root,
      encoding: 'utf8',
      env: process.env,
    }
  );

  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);

  if (result.error) {
    stop(`Prisma gagal dijalankan: ${result.error.message}`, 3);
  }

  if (result.status !== 0) {
    const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;

    const expectedPendingBaseline =
      options.allowPendingBaseline === true &&
      result.status === 1 &&
      args.join(' ') === 'migrate status' &&
      output.includes('Following migration have not yet been applied:') &&
      output.includes('20261117000000_initial_baseline');

    if (!expectedPendingBaseline) {
      stop(
        `Prisma ${args.join(' ')} gagal dengan kode ${result.status ?? 'unknown'}.`,
        3
      );
    }

    console.log('EXPECTED_PENDING_BASELINE_CONFIRMED');
  }

  return result;
}

if (process.argv.includes('--help')) {
  console.log('Usage: npm run qa:postgres:rehearsal [-- --connect | --deploy]');
  console.log('Default: offline QA target + baseline + migration inventory audit; no connection.');
  console.log('--connect: requires SPMB_QA_ALLOW_CONNECTION=1; runs prisma migrate status only.');
  console.log('--deploy: requires --connect equivalent consent, SPMB_QA_ALLOW_MIGRATIONS=1,');
  console.log('SPMB_QA_DATABASE_DISPOSABLE=1 and SPMB_QA_EXPECTED_DATABASE=<exact db name>.');
  console.log('--deploy runs migrate status, migrate deploy, then migrate status on QA target only.');
  process.exit(0);
}
if (connect && deploy) stop('Gunakan --deploy saja; opsi ini sudah menjalankan pemeriksaan status sebelum dan sesudah deploy.');
if (!fs.existsSync(schema)) stop('prisma/schema.prisma tidak ditemukan.');
if (!fs.existsSync(lock) || !fs.readFileSync(lock, 'utf8').includes('provider = "postgresql"')) stop('migration_lock.toml tidak menyatakan provider PostgreSQL.');

const pooled = readTarget('DATABASE_URL');
const direct = readTarget('DIRECT_URL');
if (pooled.database !== direct.database) stop('DATABASE_URL dan DIRECT_URL harus menunjuk database QA yang sama.');
if (pooled.host !== direct.host) stop('Host DATABASE_URL dan DIRECT_URL berbeda; rehearsal dibatalkan demi keamanan.');
const expected = process.env.SPMB_QA_EXPECTED_DATABASE;
if ((connect || deploy) && expected !== pooled.database) stop('SPMB_QA_EXPECTED_DATABASE harus sama persis dengan nama database target.');
if (deploy) {
  if (process.env.SPMB_QA_ALLOW_MIGRATIONS !== '1') stop('Set SPMB_QA_ALLOW_MIGRATIONS=1 only after explicit approval.');
  if (process.env.SPMB_QA_DATABASE_DISPOSABLE !== '1') stop('Deploy hanya diizinkan pada database QA disposable dengan SPMB_QA_DATABASE_DISPOSABLE=1.');
}
if (!fs.existsSync(baseline)) stop('Initial baseline belum terpasang. Jalankan preview, tinjau SQL, dan pasang baseline hanya jika belum pernah deploy.');
if (!fs.existsSync(cli)) stop('Prisma CLI lokal belum terpasang; tidak mengunduh paket otomatis.');

const sql = fs.readFileSync(baseline);
const digest = crypto.createHash('sha256').update(sql).digest('hex');
if (!/CREATE\s+TABLE/i.test(sql.toString('utf8')) || !/CREATE\s+TYPE/i.test(sql.toString('utf8'))) stop('Baseline SQL tidak memiliki CREATE TABLE dan CREATE TYPE.');
const migrationDirs = fs.readdirSync(path.join(root, 'prisma/migrations'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
console.log('POSTGRES_REHEARSAL_CONFIG_PASS');
console.log(`Database target: ${pooled.database}`);
console.log(`Host: ${pooled.host}:${pooled.port}`);
console.log(`Baseline SHA-256: ${digest}`);
console.log(`Active migration directories: ${migrationDirs.length}`);
console.log(`Credentials: [REDACTED]`);

if (!connect && !deploy) {
  console.log('Mode: offline audit; no database connection or changes.');
  process.exit(0);
}
if (process.env.SPMB_QA_ALLOW_CONNECTION !== '1' && !deploy) stop('Set SPMB_QA_ALLOW_CONNECTION=1 to permit read-only migrate status.');

if (deploy) {
  if (
    migrationDirs.length !== 1 ||
    migrationDirs[0] !== '20261117000000_initial_baseline'
  ) {
    stop('Direktori migrasi aktif tidak sesuai dengan baseline yang disetujui.');
  }

  console.warn(
    'WARNING: Prisma migrate deploy akan mengubah schema database QA yang dituju.'
  );

  prisma(['migrate', 'status'], {
    allowPendingBaseline: true,
  });

  prisma(['migrate', 'deploy']);
  prisma(['migrate', 'status']);

  console.log('POSTGRES_REHEARSAL_DEPLOY_PASS');
} else {
  prisma(['migrate', 'status'], {
    allowPendingBaseline: true,
  });

  console.log('POSTGRES_REHEARSAL_STATUS_PASS; database tidak diubah oleh perintah ini.');
}
