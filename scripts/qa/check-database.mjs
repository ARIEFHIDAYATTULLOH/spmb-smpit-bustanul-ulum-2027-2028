#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const required = ['DATABASE_URL', 'DIRECT_URL'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length) {
  console.error(`DATABASE_PREFLIGHT_FAIL: missing ${missing.join(', ')}`);
  process.exit(2);
}

const prismaCli = resolve(
  process.cwd(),
  'node_modules',
  'prisma',
  'build',
  'index.js',
);

function run(label, args) {
  console.log(`\n[DB QA] ${label}`);

  const result = spawnSync(process.execPath, [prismaCli, ...args], {
    stdio: 'inherit',
    env: process.env,
    cwd: process.cwd(),
    windowsHide: true,
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(3);
  }

  if (result.signal) {
    console.error(`Prisma process terminated by signal: ${result.signal}`);
    process.exit(3);
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run('Validate Prisma schema', ['validate']);
run('Check migration status (read-only)', ['migrate', 'status']);

console.log('\nDATABASE_PREFLIGHT_PASS: schema valid and migration status command completed.');
console.log('Note: this does not apply migrations or prove application workflows pass.');
