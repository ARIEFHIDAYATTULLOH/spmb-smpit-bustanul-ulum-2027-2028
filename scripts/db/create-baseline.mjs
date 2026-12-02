#!/usr/bin/env node
/**
 * BUILD 21: create a fresh-database baseline from the current Prisma schema.
 * This changes migration source files only. It never connects to or modifies a database.
 * Run only before the first deployment, or after a deliberate migration-history rebase plan.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const migrationsDir = path.join(root, 'prisma/migrations');
const schemaPath = path.join(root, 'prisma/schema.prisma');
const baselineName = '20261117000000_initial_baseline';
const baselineDir = path.join(migrationsDir, baselineName);
const archiveDir = path.join(root, 'docs/legacy-migrations/BUILD-20-incremental');
const apply = process.argv.includes('--apply');
const outputIndex = process.argv.indexOf('--output');
const outputArg = outputIndex >= 0 ? process.argv[outputIndex + 1] : null;
if (outputIndex >= 0 && (!outputArg || outputArg.startsWith('--'))) {
  console.error('BASELINE_ABORT: --output requires a project-relative file path.');
  process.exit(12);
}
const applyConfirmation = process.env.SPMB_BASELINE_APPLY_CONFIRM === 'I_HAVE_REVIEWED_AND_APPROVE_BASELINE';
const prismaCli = path.join(root, 'node_modules/prisma/build/index.js');
const help = process.argv.includes('--help') || process.argv.includes('-h');

if (help) {
  console.log('Usage: node scripts/db/create-baseline.mjs [--output <project-relative-file>] [--apply]');
  console.log('Default: generate and inspect a temporary SQL baseline only.');
  console.log('--output: save a validated preview inside the project (refuses overwrite and path traversal).');
  console.log('--apply: archive current incremental migration folders and install the generated baseline.');
  console.log('Apply requires SPMB_BASELINE_APPLY_CONFIRM=I_HAVE_REVIEWED_AND_APPROVE_BASELINE.');
  console.log('This script never connects to PostgreSQL and never runs migrate deploy.');
  process.exit(0);
}

if (!fs.existsSync(schemaPath) || !fs.existsSync(migrationsDir)) {
  console.error('BASELINE_FAIL: prisma/schema.prisma or prisma/migrations not found.');
  process.exit(2);
}
if (fs.existsSync(baselineDir) || fs.existsSync(archiveDir)) {
  console.error('BASELINE_ABORT: baseline or legacy archive already exists. Review manually; refusing to overwrite.');
  process.exit(3);
}

const tempSql = outputArg
  ? path.resolve(root, outputArg)
  : path.join(os.tmpdir(), `spmb-build38-baseline-${process.pid}.sql`);
if (outputArg) {
  const relative = path.relative(root, tempSql);
  if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {
    console.error('BASELINE_ABORT: --output must resolve to a file inside the project directory.');
    process.exit(10);
  }
  if (fs.existsSync(tempSql)) {
    console.error(`BASELINE_ABORT: output already exists; refusing to overwrite: ${relative}`);
    process.exit(11);
  }
  fs.mkdirSync(path.dirname(tempSql), { recursive: true });
}
if (!fs.existsSync(prismaCli)) {
  console.error('BASELINE_BLOCKED: local Prisma CLI is missing. Run npm ci after package-lock.json is prepared; this script will not invoke npx or download packages.');
  process.exit(7);
}
const generated = spawnSync(process.execPath, [
  prismaCli, 'migrate', 'diff', '--from-empty', '--to-schema-datamodel', 'prisma/schema.prisma', '--script'
], { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, env: process.env });

if (generated.error || generated.status !== 0 || !generated.stdout?.trim()) {
  console.error('BASELINE_FAIL: Prisma could not generate SQL from the current schema.');
  if (generated.error) console.error(generated.error.message);
  if (generated.stderr) console.error(generated.stderr.trim());
  process.exit(generated.status || 4);
}

const sql = generated.stdout.trim() + '\n';
if (!sql.includes('CREATE TABLE') || !sql.includes('CREATE TYPE')) {
  console.error('BASELINE_ABORT: generated SQL does not contain expected PostgreSQL tables and enum types.');
  process.exit(5);
}
const digest = crypto.createHash('sha256').update(sql).digest('hex');
const tableCount = (sql.match(/CREATE TABLE\s+/g) || []).length;
const enumCount = (sql.match(/CREATE TYPE\s+/g) || []).length;
console.log(`Schema: prisma/schema.prisma`);
console.log(`Generated SQL: ${sql.length.toLocaleString('en-US')} bytes`);
console.log(`Tables: ${tableCount}; enum types: ${enumCount}`);
console.log(`SHA-256: ${digest}`);

fs.writeFileSync(tempSql, sql, { flag: 'wx' });
const validation = spawnSync(process.execPath, ['scripts/db/validate-baseline.mjs', tempSql], { cwd: root, encoding: 'utf8', env: process.env });
if (validation.status !== 0) {
  console.error('BASELINE_ABORT: generated SQL did not pass model/enum coverage validation.');
  if (validation.stdout) console.error(validation.stdout.trim());
  if (validation.stderr) console.error(validation.stderr.trim());
  fs.rmSync(tempSql, { force: true });
  process.exit(8);
}
if (!apply) {
  console.log('\nBASELINE_PREVIEW_READY: no project migration files or database were changed.');
  console.log(`${outputArg ? 'Saved SQL preview' : 'Temporary SQL preview'}: ${tempSql}`);
  console.log('Review the SQL, then rerun with --apply only if this project has never been deployed.');
  process.exit(0);
}

if (!applyConfirmation) {
  console.error('BASELINE_ABORT: set SPMB_BASELINE_APPLY_CONFIRM=I_HAVE_REVIEWED_AND_APPROVE_BASELINE only after reviewing the SQL and confirming this project has never been deployed.');
  fs.rmSync(tempSql, { force: true });
  process.exit(9);
}

const activeEntries = fs.readdirSync(migrationsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const migrationFiles = activeEntries.filter((name) => fs.existsSync(path.join(migrationsDir, name, 'migration.sql')));
if (migrationFiles.length === 0) {
  console.error('BASELINE_ABORT: no incremental migration folders found to archive; refusing ambiguous apply.');
  process.exit(6);
}

// Prepare all outputs before changing the active migration directory.
fs.mkdirSync(path.dirname(archiveDir), { recursive: true });
fs.mkdirSync(archiveDir, { recursive: false });
for (const name of migrationFiles) {
  fs.cpSync(path.join(migrationsDir, name), path.join(archiveDir, name), { recursive: true, errorOnExist: true });
}
fs.mkdirSync(baselineDir, { recursive: false });
fs.writeFileSync(path.join(baselineDir, 'migration.sql'), sql, { flag: 'wx' });

// Keep migration_lock.toml; move only timestamped migration directories out of Prisma's active path.
for (const name of migrationFiles) fs.rmSync(path.join(migrationsDir, name), { recursive: true, force: false });
fs.writeFileSync(path.join(archiveDir, 'ARCHIVE-NOTE.md'), [
  '# Archived incremental migrations',
  '',
  'These migrations were archived when BUILD 21 generated a fresh-database baseline from the current Prisma schema.',
  'They are retained for historical reference and must not be applied on top of the new baseline.',
  'This archive operation does not modify any PostgreSQL database or migration history.',
  ''
].join('\n'), { flag: 'wx' });
fs.rmSync(tempSql, { force: true });
console.log(`\nBASELINE_INSTALLED: prisma/migrations/${baselineName}/migration.sql`);
console.log(`LEGACY_ARCHIVED: docs/legacy-migrations/BUILD-20-incremental (${migrationFiles.length} folders)`);
console.log('Database untouched. Validate with prisma validate, then test migrate deploy on a disposable empty PostgreSQL database.');
