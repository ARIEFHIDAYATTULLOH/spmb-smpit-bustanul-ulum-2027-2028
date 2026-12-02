#!/usr/bin/env node
/** BUILD 33: dependency and Prisma runtime preflight without opening a database connection. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mode = process.argv[2] || 'check';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const lockPath = path.join(root, 'package-lock.json');
const modulesPath = path.join(root, 'node_modules');
const prismaBin = path.join(modulesPath, '.bin', process.platform === 'win32' ? 'prisma.cmd' : 'prisma');
const safeDb = 'postgresql://build33_validation:validation-only@127.0.0.1:5432/spmb_validation_only?schema=public';

function report(label, ok, detail) {
  console.log(`[${ok ? 'PASS' : 'WARN'}] ${label}: ${detail}`);
  return ok;
}

function runNpm(scriptName) {
  console.log(`\n> npm run ${scriptName}`);
  const result = spawnSync(npm, ['run', scriptName], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      // Prisma schema validation and client generation must never use a user's real DB URL.
      DATABASE_URL: safeDb,
      DIRECT_URL: safeDb,
    },
  });
  return result.status === 0;
}

if (mode === '--help' || mode === 'help') {
  console.log('Usage: node scripts/setup/runtime-validation.mjs <check|prisma>');
  console.log('check: inspect local dependencies and lockfile; prisma: run validate + generate.');
  console.log('Prisma mode uses a loopback validation-only URL and does not connect to PostgreSQL.');
  process.exit(0);
}

if (mode === 'check') {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const npmVersion = spawnSync(npm, ['--version'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
  const lockExists = fs.existsSync(lockPath);
  let lockMatches = false;
  if (lockExists) {
    try {
      const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
      lockMatches = lock.name === pkg.name && lock.version === pkg.version && Boolean(lock.packages?.['']);
    } catch { /* malformed lockfile is reported below */ }
  }
  const checks = [
    report('Node.js', nodeMajor >= 22, `${process.version}; required >=22`),
    report('npm', npmVersion.status === 0 && Number(npmVersion.stdout.trim().split('.')[0]) >= 10, npmVersion.status === 0 ? `v${npmVersion.stdout.trim()}; required >=10` : 'npm unavailable'),
    report('package-lock.json', lockExists && lockMatches, lockExists ? (lockMatches ? 'matches package.json identity' : 'invalid or mismatched') : 'missing; run npm run setup:lockfile on a machine with registry access'),
    report('node_modules', fs.existsSync(modulesPath), fs.existsSync(modulesPath) ? 'directory exists' : 'missing; run npm run setup:install after lockfile generation'),
    report('Prisma CLI', fs.existsSync(prismaBin), fs.existsSync(prismaBin) ? 'local project binary found' : 'not installed locally'),
  ];
  console.log(`\nRuntime preflight: ${checks.filter(Boolean).length} PASS, ${checks.length - checks.filter(Boolean).length} WARN.`);
  if (checks.some((ok) => !ok)) process.exitCode = 2;
} else if (mode === 'prisma') {
  if (!fs.existsSync(prismaBin)) {
    console.error('Prisma CLI tidak ditemukan. Jalankan npm run setup:lockfile lalu npm run setup:install.');
    process.exit(2);
  }
  const valid = runNpm('db:validate');
  if (!valid) process.exit(1);
  const generated = runNpm('db:generate');
  if (!generated) process.exit(1);
  console.log('\nPRISMA_RUNTIME_VALIDATION_PASS');
  console.log('Schema validation and client generation completed. No PostgreSQL connection was opened.');
} else {
  console.error('Mode tidak dikenal. Gunakan check atau prisma.');
  process.exit(2);
}
