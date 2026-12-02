#!/usr/bin/env node
/** Guarded PostgreSQL migration gate. Default mode is configuration-only and never connects. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const schema = path.join(root, 'prisma/schema.prisma');
const baseline = path.join(root, 'prisma/migrations/20261117000000_initial_baseline/migration.sql');
const prismaCli = path.join(root, 'node_modules/prisma/build/index.js');
const execute = process.argv.includes('--execute');

function stop(message, code = 2) {
  console.error(`POSTGRES_MIGRATION_GATE_BLOCKED: ${message}`);
  process.exit(code);
}
function target(name) {
  const raw = process.env[name];
  if (!raw) stop(`${name} belum diatur.`);
  let url;
  try { url = new URL(raw); } catch { stop(`${name} bukan URL yang valid.`); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) stop(`${name} harus menggunakan PostgreSQL.`);
  const database = decodeURIComponent(url.pathname.replace(/^\//, '')).toLowerCase();
  if (!database || !/(^|[_-])(test|qa)([_-]|$)/i.test(database)) stop(`${name} harus menunjuk database dengan penanda _test atau _qa.`);
  if (/(prod|production|live|utama)/i.test(database)) stop(`${name} tampak menunjuk database produksi.`);
  if (!url.hostname) stop(`${name} tidak memiliki hostname.`);
  return { database, host: url.hostname, port: url.port || '5432' };
}

if (process.argv.includes('--help')) {
  console.log('Usage: npm run qa:postgres:migration-gate [-- --execute]');
  console.log('Default: configuration-only check. No network connection or database changes.');
  console.log('Execute requires DATABASE_URL and DIRECT_URL for the same *_test or *_qa database,');
  console.log('a reviewed initial baseline migration, local Prisma CLI, --execute, and');
  console.log('SPMB_QA_ALLOW_MIGRATIONS=1. Runs only `prisma migrate deploy` on that QA target.');
  process.exit(0);
}

if (!fs.existsSync(schema)) stop('prisma/schema.prisma tidak ditemukan.');
const pooled = target('DATABASE_URL');
const direct = target('DIRECT_URL');
if (pooled.database !== direct.database) stop('DATABASE_URL dan DIRECT_URL harus menunjuk database QA yang sama.');
if (pooled.host !== direct.host) console.warn('PERINGATAN: host DATABASE_URL dan DIRECT_URL berbeda; pastikan keduanya milik lingkungan QA yang sama.');
console.log('POSTGRES_MIGRATION_GATE_CONFIG_PASS');
console.log(`Target database: ${pooled.database}`);
console.log(`DATABASE_URL host: ${pooled.host}:${pooled.port}`);
console.log(`DIRECT_URL host: ${direct.host}:${direct.port}`);
console.log('Credentials: [REDACTED]');

if (!execute) {
  console.log('Mode: read-only configuration check; tidak ada koneksi database.');
  console.log('Untuk eksekusi, baseline harus tersedia dan seluruh persetujuan eksplisit wajib dipenuhi.');
  process.exit(0);
}
if (process.env.SPMB_QA_ALLOW_MIGRATIONS !== '1') stop('Set SPMB_QA_ALLOW_MIGRATIONS=1 setelah memastikan target adalah database QA disposable.');
if (!fs.existsSync(prismaCli)) stop('Prisma CLI lokal belum terpasang. Jalankan setup dependency terlebih dahulu.');
if (!fs.existsSync(baseline)) stop('Initial baseline migration belum tersedia. Buat dan tinjau baseline terlebih dahulu; migrasi incremental tidak aman untuk database kosong.');

const validation = spawnSync(process.execPath, ['scripts/qa/validate-schema-integrity.mjs', '--baseline', baseline], {
  cwd: root, encoding: 'utf8', stdio: 'inherit', env: process.env,
});
if (validation.error) stop(`Validasi baseline gagal dijalankan: ${validation.error.message}`, 3);
if (validation.status !== 0) stop('Baseline SQL tidak lolos pemeriksaan cakupan schema.', 3);

console.log('Menjalankan Prisma migrate deploy pada target QA yang telah disetujui.');
const result = spawnSync(process.execPath, [prismaCli, 'migrate', 'deploy', '--schema', schema], {
  cwd: root, stdio: 'inherit', env: process.env,
});
if (result.error) stop(`Prisma migrate deploy gagal dijalankan: ${result.error.message}`, 4);
if (result.status !== 0) stop(`Prisma migrate deploy berakhir dengan kode ${result.status ?? 'tidak diketahui'}.`, 4);
console.log('POSTGRES_MIGRATION_GATE_PASS');
