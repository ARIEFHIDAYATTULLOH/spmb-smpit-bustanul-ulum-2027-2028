#!/usr/bin/env node
/** BUILD 35: dependency manifest and lockfile consistency audit. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mode = process.argv[2] || 'check';
const pkgPath = path.join(root, 'package.json');
const lockPath = path.join(root, 'package-lock.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

function compareMap(label, expected = {}, actual = {}) {
  const keys = [...new Set([...Object.keys(expected), ...Object.keys(actual)])].sort();
  for (const key of keys) {
    if (expected[key] !== actual[key]) fail(`${label} mismatch for ${key}: package.json=${expected[key] ?? '<missing>'}; lock=${actual[key] ?? '<missing>'}`);
  }
}

function inspect() {
  if (!pkg.name || !pkg.version || !pkg.scripts || !pkg.dependencies || !pkg.devDependencies) fail('package.json is missing required identity/scripts/dependency sections.');
  const all = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const [name, spec] of Object.entries(all)) {
    if (typeof spec !== 'string' || !spec.trim()) fail(`Invalid dependency specification: ${name}`);
  }
  const prismaClient = pkg.dependencies?.['@prisma/client'];
  const prismaCli = pkg.devDependencies?.prisma;
  if (!prismaClient || !prismaCli) fail('Both @prisma/client and prisma CLI must be declared.');
  else {
    const clientMajor = String(prismaClient).match(/(?:\^|~)?(\d+)/)?.[1];
    const cliMajor = String(prismaCli).match(/(?:\^|~)?(\d+)/)?.[1];
    if (clientMajor && cliMajor && clientMajor !== cliMajor) fail(`Prisma major mismatch: @prisma/client=${prismaClient}, prisma=${prismaCli}.`);
  }
  if (pkg.dependencies?.next !== pkg.devDependencies?.['eslint-config-next']) fail('next and eslint-config-next must use the same version.');
  if (pkg.dependencies?.react !== pkg.dependencies?.['react-dom']) fail('react and react-dom must use the same version.');
  if (pkg.engines?.node !== '>=22' || pkg.engines?.npm !== '>=10') warn('Expected engine policy is Node.js >=22 and npm >=10.');

  if (!fs.existsSync(lockPath)) {
    warn('package-lock.json is missing; reproducible npm ci installation is blocked.');
  } else {
    let lock;
    try { lock = JSON.parse(fs.readFileSync(lockPath, 'utf8')); }
    catch { fail('package-lock.json is not valid JSON.'); }
    if (lock) {
      if (lock.name !== pkg.name || lock.version !== pkg.version) fail('Lockfile project identity does not match package.json.');
      if (!Number.isInteger(lock.lockfileVersion) || lock.lockfileVersion < 3) fail('Lockfile version 3 or newer is required for npm 10.');
      const rootPackage = lock.packages?.[''];
      if (!rootPackage) fail('Lockfile is missing packages[""] root metadata.');
      else {
        compareMap('dependencies', pkg.dependencies, rootPackage.dependencies);
        compareMap('devDependencies', pkg.devDependencies, rootPackage.devDependencies);
        compareMap('optionalDependencies', pkg.optionalDependencies, rootPackage.optionalDependencies);
      }
    }
  }
  return { errors, warnings };
}

if (mode === 'help' || mode === '--help') {
  console.log('Usage: node scripts/setup/manifest-integrity.mjs <check|registry>');
  console.log('check is offline. registry runs npm ping and may access the configured npm registry.');
  process.exit(0);
}
if (mode !== 'check' && mode !== 'registry') {
  console.error(`Unknown mode: ${mode}`);
  process.exit(2);
}

const result = inspect();
console.log('SPMB DEPENDENCY MANIFEST INTEGRITY');
console.log(`[INFO] ${pkg.name}@${pkg.version}`);
console.log(`[INFO] Dependencies: ${Object.keys(pkg.dependencies || {}).length}; devDependencies: ${Object.keys(pkg.devDependencies || {}).length}`);
for (const item of result.warnings) console.log(`[WARN] ${item}`);
for (const item of result.errors) console.error(`[FAIL] ${item}`);
if (mode === 'registry') {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const ping = spawnSync(npm, ['ping', '--fetch-retries=0', '--fetch-timeout=10000'], {
    cwd: root, encoding: 'utf8', shell: process.platform === 'win32'
  });
  if (ping.status === 0) console.log('[PASS] npm registry responded to npm ping.');
  else {
    console.error('[FAIL] npm registry did not respond. Check network, proxy, DNS, and npm registry settings.');
    process.exitCode = 1;
  }
}
if (result.errors.length) process.exitCode = 1;
else if (result.warnings.length) process.exitCode = process.exitCode || 2;
else console.log('DEPENDENCY_MANIFEST_PASS');
