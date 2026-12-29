#!/usr/bin/env node
/** BUILD 30: source/configuration pre-installation readiness audit. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const strict = process.argv.includes('--strict');
const results = [];
const add = (status, label, detail) => results.push({ status, label, detail });
const exists = (relative) => fs.existsSync(path.join(root, relative));

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const schema = fs.readFileSync(path.join(root, 'prisma/schema.prisma'), 'utf8');
const lock = fs.readFileSync(path.join(root, 'prisma/migrations/migration_lock.toml'), 'utf8');
const envExample = fs.readFileSync(path.join(root, '.env.example'), 'utf8');

const nodeMajor = Number(process.versions.node.split('.')[0]);
add(nodeMajor >= 22 ? 'PASS' : 'WARN', 'Node.js runtime', `Detected ${process.versions.node}; project requires Node.js 22 or newer.`);

const requiredFiles = [
  'prisma/schema.prisma', 'prisma/migrations/migration_lock.toml', '.env.example',
  'scripts/bootstrap-admin.ts', 'scripts/qa/check-database.mjs',
  'scripts/qa/smoke-http.mjs', 'scripts/qa/test-postgres-transactions.mjs',
  'docs/BUILD-30-PREINSTALL-READINESS.md', 'docs/BUILD-31-DEPENDENCY-ENVIRONMENT-SETUP.md',
  'scripts/setup/dependencies.mjs', 'scripts/setup/environment.mjs',
  'scripts/setup/runtime-validation.mjs', 'docs/BUILD-33-DEPENDENCY-PRISMA-RUNTIME.md'
];
const missing = requiredFiles.filter((file) => !exists(file));
add(missing.length ? 'FAIL' : 'PASS', 'Required project files', missing.length ? `Missing: ${missing.join(', ')}` : `${requiredFiles.length} required files present.`);

const migrationRoot = path.join(root, 'prisma/migrations');
const migrations = fs.readdirSync(migrationRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const malformed = migrations.filter((name) => !/^\d{14}_[a-z0-9_]+$/.test(name));
const timestamps = migrations.map((name) => name.slice(0, 14));
const duplicateTimestamps = [...new Set(timestamps.filter((value, index) => timestamps.indexOf(value) !== index))];
const emptyMigrations = migrations.filter((name) => !exists(`prisma/migrations/${name}/migration.sql`));
const migrationProblems = [
  ...malformed.map((name) => `invalid folder name: ${name}`),
  ...duplicateTimestamps.map((value) => `duplicate timestamp: ${value}`),
  ...emptyMigrations.map((name) => `missing migration.sql: ${name}`)
];
add(migrationProblems.length ? 'FAIL' : 'PASS', 'Prisma migration directory', migrationProblems.length ? migrationProblems.join('; ') : `${migrations.length} migrations have unique timestamps and SQL files.`);
add(/provider\s*=\s*"postgresql"/.test(lock) ? 'PASS' : 'FAIL', 'Migration provider', 'migration_lock.toml must declare postgresql.');

const modelCount = (schema.match(/^model\s+\w+\s*\{/gm) || []).length;
const enumCount = (schema.match(/^enum\s+\w+\s*\{/gm) || []).length;
add(modelCount > 0 && enumCount > 0 ? 'PASS' : 'FAIL', 'Prisma schema inventory', `${modelCount} models and ${enumCount} enums detected (structural count only).`);

const requiredScripts = ['test:all', 'qa:db', 'qa:http', 'qa:preinstall', 'db:validate', 'db:generate', 'typecheck', 'lint', 'build', 'setup:runtime', 'setup:prisma'];
const missingScripts = requiredScripts.filter((name) => !pkg.scripts?.[name]);
add(missingScripts.length ? 'FAIL' : 'PASS', 'Package scripts', missingScripts.length ? `Missing scripts: ${missingScripts.join(', ')}` : `${requiredScripts.length} required QA/setup scripts registered.`);

if (exists('package-lock.json')) {
  add('PASS', 'Dependency lockfile', 'package-lock.json is present; npm ci can use the committed lockfile.');
} else {
  add('WARN', 'Dependency lockfile', 'package-lock.json is absent. Generate and commit it on a machine with npm registry access before reproducible installation; npm ci cannot run without it.');
}

const baselineDir = path.join(migrationRoot, '20261117000000_initial_baseline');
if (fs.existsSync(path.join(baselineDir, 'migration.sql'))) {
  add('PASS', 'Initial baseline migration', 'Baseline SQL exists. It still requires review and deployment against a disposable empty PostgreSQL database.');
} else {
  add('WARN', 'Initial baseline migration', 'Baseline SQL has not been generated. Run npm run db:baseline:preview after installing dependencies, review the SQL, then follow BUILD 21 before any deployment.');
}

const dbConfigured = Boolean(process.env.DATABASE_URL && !/USER:PASSWORD|HOST/.test(process.env.DATABASE_URL));
add(dbConfigured ? 'PASS' : 'WARN', 'PostgreSQL connection', 'DATABASE_URL is not configured in this audit environment; no database connection or migration was attempted.');

const envPlaceholders = [/replace[-_]with[-_]/i, /replace[-_]me/i, /USER:PASSWORD/, /YOUR[-_]DIRECT[-_]HOST/i];
const unresolved = envPlaceholders.filter((pattern) => pattern.test(envExample));
add('WARN', 'External secrets and storage', `Example environment contains ${unresolved.length} placeholder patterns. Configure private R2 credentials and production secrets locally; never commit .env.`);

console.log('\nSPMB — PRE-INSTALLATION READINESS\n');
for (const item of results) console.log(`[${item.status}] ${item.label}: ${item.detail}`);
const failures = results.filter((item) => item.status === 'FAIL').length;
const warnings = results.filter((item) => item.status === 'WARN').length;
console.log(`\nSummary: ${results.length - failures - warnings} PASS, ${warnings} WARN, ${failures} FAIL.`);
if (failures || (strict && warnings)) process.exit(1);
console.log(strict ? 'STRICT_READINESS_PASS' : 'SOURCE_PREFLIGHT_COMPLETE (warnings require action before installation)');
