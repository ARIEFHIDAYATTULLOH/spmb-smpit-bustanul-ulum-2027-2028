#!/usr/bin/env node
/** BUILD 34: guarded local TypeScript, ESLint and production-build gate. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mode = process.argv[2] || 'all';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const lockPath = path.join(root, 'package-lock.json');
const modulesPath = path.join(root, 'node_modules');
const safeDb = 'postgresql://build34_validation:validation-only@127.0.0.1:5432/spmb_build34_validation?schema=public';
const commands = {
  typecheck: 'typecheck',
  lint: 'lint',
  build: 'build',
};

function usage() {
  console.log('Usage: node scripts/qa/quality-gate.mjs <all|typecheck|lint|build|help>');
  console.log('Requires an existing package-lock.json and installed node_modules.');
  console.log('Build uses loopback-only validation URLs and does not deploy migrations or connect to PostgreSQL.');
}

if (mode === 'help' || mode === '--help') {
  usage();
  process.exit(0);
}

const selected = mode === 'all' ? ['typecheck', 'lint', 'build'] : [mode];
if (!selected.every((key) => Object.hasOwn(commands, key))) {
  console.error(`Mode tidak dikenal: ${mode}`);
  usage();
  process.exit(2);
}

const lockValid = (() => {
  try {
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    return lock.name === packageJson.name && lock.version === packageJson.version && Boolean(lock.packages?.['']);
  } catch {
    return false;
  }
})();

const prerequisites = [
  ['package-lock.json', lockValid, 'Generate and review it with npm run setup:lockfile.'],
  ['node_modules', fs.existsSync(modulesPath), 'Run npm run setup:install after the lockfile is available.'],
];
const failedPrerequisites = prerequisites.filter(([, ok]) => !ok);
for (const [name, ok, remedy] of prerequisites) {
  console.log(`[${ok ? 'PASS' : 'BLOCKED'}] ${name}${ok ? '' : `: ${remedy}`}`);
}
if (failedPrerequisites.length) {
  console.error('\nQUALITY_GATE_NOT_RUN: prerequisites are incomplete. No install, network request, database connection, or migration was attempted.');
  process.exit(2);
}

let failures = 0;
for (const key of selected) {
  const scriptName = commands[key];
  console.log(`\n> npm run ${scriptName}`);
  const result = spawnSync(npm, ['run', scriptName], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: {
      ...process.env,
      // Prisma generate during `next build` must not receive a real database URL.
      DATABASE_URL: safeDb,
      DIRECT_URL: safeDb,
    },
  });
  if (result.status !== 0) {
    failures += 1;
    console.error(`[FAIL] ${key} exited with status ${result.status ?? 'unknown'}`);
    if (mode === 'all') break;
  } else {
    console.log(`[PASS] ${key}`);
  }
}

if (failures) {
  console.error(`\nQUALITY_GATE_FAIL: ${failures} stage(s) failed.`);
  process.exit(1);
}
console.log(`\nQUALITY_GATE_PASS: ${selected.join(', ')} completed.`);
console.log('No database migration or PostgreSQL write was performed.');
