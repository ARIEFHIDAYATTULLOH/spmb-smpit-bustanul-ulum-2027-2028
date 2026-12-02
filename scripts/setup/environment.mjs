#!/usr/bin/env node
/** BUILD 31: local environment diagnostics; never prints secret values. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const checks = [];
const add = (ok, label, detail) => checks.push({ ok, label, detail });
const nodeMajor = Number(process.versions.node.split('.')[0]);
add(nodeMajor >= 22, 'Node.js >= 22', process.version);
const npmResult = spawnSync(npm, ['--version'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
add(npmResult.status === 0, 'npm available', npmResult.status === 0 ? npmResult.stdout.trim() : 'npm command not found');
add(fs.existsSync(path.join(root, 'package-lock.json')), 'npm lockfile', fs.existsSync(path.join(root, 'package-lock.json')) ? 'present' : 'missing; run npm run setup:lockfile');
add(fs.existsSync(path.join(root, '.env')), 'local .env', fs.existsSync(path.join(root, '.env')) ? 'present (values intentionally not displayed)' : 'missing; copy .env.example to .env and fill local values');
add(Boolean(pkg.engines?.node), 'Node engine declaration', pkg.engines?.node || 'missing');
for (const c of checks) console.log(`[${c.ok ? 'PASS' : 'WARN'}] ${c.label}: ${c.detail}`);
const failed = checks.filter(c => !c.ok).length;
console.log(`\nEnvironment check: ${checks.length - failed} PASS, ${failed} WARN.`);
if (failed) process.exitCode = 1;
