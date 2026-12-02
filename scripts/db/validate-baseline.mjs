#!/usr/bin/env node
/** Validate a generated Prisma baseline SQL file against schema.prisma. No database access. */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const input = process.argv[2];
if (!input || input === '--help') {
  console.log('Usage: node scripts/db/validate-baseline.mjs <path-to-generated-baseline.sql>');
  console.log('Checks generated SQL coverage against every Prisma model and enum. Does not connect to PostgreSQL.');
  process.exit(input === '--help' ? 0 : 2);
}
const baseline = path.resolve(process.cwd(), input);
const cli = process.platform === 'win32' ? 'node.exe' : process.execPath;
const result = spawnSync(cli, ['scripts/qa/validate-schema-integrity.mjs', '--baseline', baseline], {
  cwd: root, stdio: 'inherit', env: process.env,
});
if (result.error) {
  console.error(`BASELINE_VALIDATION_FAIL: ${result.error.message}`);
  process.exit(3);
}
process.exit(result.status ?? 1);
