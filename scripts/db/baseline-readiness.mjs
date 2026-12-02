#!/usr/bin/env node
/** BUILD 36: read-only preflight for Prisma baseline generation. Never connects to a database. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const strict = process.argv.includes('--strict');
const schemaPath = path.join(root, 'prisma/schema.prisma');
const migrationsPath = path.join(root, 'prisma/migrations');
const cliPath = path.join(root, 'node_modules/prisma/build/index.js');
const packagePath = path.join(root, 'package.json');
const lockPath = path.join(root, 'package-lock.json');
const checks = [];
const add = (label, ok, detail, blocking = false) => checks.push({ label, ok, detail, blocking });

if (!fs.existsSync(schemaPath) || !fs.existsSync(migrationsPath) || !fs.existsSync(packagePath)) {
  console.error('BASELINE_READINESS_FAIL: project schema, migrations, or package manifest missing.');
  process.exit(2);
}
const schema = fs.readFileSync(schemaPath, 'utf8');
const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
const models = [...schema.matchAll(/^model\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{/gm)].map(x => x[1]);
const enums = [...schema.matchAll(/^enum\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{/gm)].map(x => x[1]);
const migrationDirs = fs.readdirSync(migrationsPath, { withFileTypes: true }).filter(x => x.isDirectory()).map(x => x.name).sort();
const lock = fs.existsSync(path.join(migrationsPath, 'migration_lock.toml')) ? fs.readFileSync(path.join(migrationsPath, 'migration_lock.toml'), 'utf8') : '';
const baselineDirs = migrationDirs.filter(x => /initial_baseline/.test(x));
const activeSql = migrationDirs.filter(x => fs.existsSync(path.join(migrationsPath, x, 'migration.sql')));

add('Prisma schema inventory', models.length > 0 && enums.length > 0, `${models.length} model; ${enums.length} enum (static inventory only)`);
add('PostgreSQL migration provider', /provider\s*=\s*"postgresql"/.test(lock), 'migration_lock.toml');
add('Incremental migration files', activeSql.length === migrationDirs.length && activeSql.length > 0, `${activeSql.length}/${migrationDirs.length} folders contain migration.sql`);
add('Initial baseline state', baselineDirs.length === 0, baselineDirs.length ? `Existing: ${baselineDirs.join(', ')}` : 'No baseline SQL installed yet');
add('Local Prisma CLI', fs.existsSync(cliPath), fs.existsSync(cliPath) ? 'Prisma CLI found locally' : 'Missing; npm ci required before Prisma validation/generation', true);
add('Dependency lockfile', fs.existsSync(lockPath), fs.existsSync(lockPath) ? 'package-lock.json present' : 'Missing; generate and review on a registry-connected machine before npm ci', true);
add('Baseline generator scripts', Boolean(pkg.scripts?.['db:baseline:preview'] && pkg.scripts?.['db:baseline:apply']), 'Preview and guarded apply commands registered');

console.log('SPMB BUILD 36 | BASELINE READINESS (READ-ONLY)');
for (const c of checks) console.log(`${c.ok ? 'PASS' : c.blocking ? 'BLOCKED' : 'WARN'} ${c.label}: ${c.detail}`);
const blockers = checks.filter(x => !x.ok && x.blocking).length;
const failures = checks.filter(x => !x.ok && !x.blocking).length;
console.log(`\nResult: ${blockers ? 'NOT READY' : failures ? 'REVIEW REQUIRED' : 'READY'} | ${checks.filter(x => x.ok).length} pass | ${blockers} blocker(s) | ${failures} warning(s)`);
console.log('No Prisma CLI command, network request, database connection, or migration was executed.');
if (strict && (blockers || failures)) process.exit(3);
