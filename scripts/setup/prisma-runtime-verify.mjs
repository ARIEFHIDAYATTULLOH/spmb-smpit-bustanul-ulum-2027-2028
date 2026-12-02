#!/usr/bin/env node
/** BUILD 38: execute the locally installed Prisma CLI only, with non-routable validation URLs. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const cli = path.join(root, 'node_modules/prisma/build/index.js');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const safeUrl = 'postgresql://spmb_build38_validation:validation-only@127.0.0.1:5432/spmb_validation_only?schema=public';
const safeEnv = { ...process.env, DATABASE_URL: safeUrl, DIRECT_URL: safeUrl };
const timeout = 120_000;

if (!fs.existsSync(cli)) {
  console.error('PRISMA_RUNTIME_BLOCKED: local Prisma CLI missing. Run npm run setup:bootstrap on a registry-connected machine.');
  process.exit(2);
}
const expected = String(manifest.devDependencies?.prisma || manifest.dependencies?.prisma || '').replace(/^[^0-9]*/, '').split('.')[0];
const client = String(manifest.dependencies?.['@prisma/client'] || '').replace(/^[^0-9]*/, '').split('.')[0];
if (!expected || !client || expected !== client) {
  console.error(`PRISMA_RUNTIME_FAIL: prisma and @prisma/client major versions do not align (${expected || 'unknown'} / ${client || 'unknown'}).`);
  process.exit(3);
}

function run(args, label) {
  console.log(`\n[PRISMA] ${label}`);
  const r = spawnSync(process.execPath, [cli, ...args], {
    cwd: root, env: safeEnv, encoding: 'utf8', timeout, maxBuffer: 16 * 1024 * 1024,
  });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (r.error) console.error(r.error.message);
  return r.status === 0;
}

console.log('SPMB BUILD 38 | LOCAL PRISMA RUNTIME VERIFICATION');
if (!run(['--version'], 'CLI version and engine availability')) process.exit(4);
if (!run(['validate', '--schema', 'prisma/schema.prisma'], 'Validate Prisma schema')) process.exit(5);
if (!run(['generate', '--schema', 'prisma/schema.prisma'], 'Generate Prisma Client')) process.exit(6);
console.log('\nPRISMA_RUNTIME_VERIFY_PASS');
console.log('Validation URLs are loopback-only placeholders. No PostgreSQL connection, migration, or production database operation was performed.');
