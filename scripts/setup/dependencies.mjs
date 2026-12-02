#!/usr/bin/env node
/** BUILD 31: generate a real npm lockfile or install from an existing lockfile. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mode = process.argv[2] || 'check';
const pkgPath = path.join(root, 'package.json');
const lockPath = path.join(root, 'package-lock.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const backupPath = `${lockPath}.build35-backup`;

function validateLockfile() {
  if (!fs.existsSync(lockPath)) throw new Error('npm completed without producing package-lock.json.');
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  if (lock.name !== pkg.name || lock.version !== pkg.version || lock.lockfileVersion < 3 || !lock.packages?.['']) {
    throw new Error('Generated lockfile identity/format does not match package.json.');
  }
  const root = lock.packages[''];
  for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
    const expected = pkg[section] || {};
    const actual = root[section] || {};
    if (JSON.stringify(Object.keys(expected).sort().map(k => [k, expected[k]])) !== JSON.stringify(Object.keys(actual).sort().map(k => [k, actual[k]]))) {
      throw new Error(`Lockfile ${section} do not exactly match package.json.`);
    }
  }
  return lock;
}

if (mode === 'check') {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const npmVersion = spawnSync(npm, ['--version'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
  const hasLock = fs.existsSync(lockPath);
  console.log(`Node.js: ${process.version} ${nodeMajor >= 22 ? 'PASS' : 'FAIL (requires >=22)'}`);
  console.log(`npm: ${npmVersion.status === 0 ? npmVersion.stdout.trim() : 'unavailable'}`);
  console.log(`package-lock.json: ${hasLock ? 'present' : 'missing'}`);
  if (nodeMajor < 22 || npmVersion.status !== 0) process.exit(1);
  if (!hasLock) process.exitCode = 2;
} else if (mode === 'lockfile') {
  console.log('Generating package-lock.json from package.json using the configured npm registry...');
  if (fs.existsSync(lockPath)) fs.copyFileSync(lockPath, backupPath);
  const result = spawnSync(npm, ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund', '--fetch-retries=2', '--fetch-timeout=30000'], {
    cwd: root, stdio: 'inherit', shell: process.platform === 'win32'
  });
  try {
    if (result.status !== 0) throw new Error('npm exited unsuccessfully.');
    const lock = validateLockfile();
    console.log(`Lockfile generated: lockfileVersion=${lock.lockfileVersion}; ${Object.keys(lock.packages).length} package entries.`);
    if (fs.existsSync(backupPath)) fs.rmSync(backupPath, { force: true });
  } catch (error) {
    if (fs.existsSync(backupPath)) {
      fs.copyFileSync(backupPath, lockPath);
      fs.rmSync(backupPath, { force: true });
    } else if (fs.existsSync(lockPath)) fs.rmSync(lockPath, { force: true });
    console.error(`Lockfile generation failed safely: ${error.message}`);
    console.error('Previous valid lockfile was restored, or partial output removed. Check network, proxy, DNS, npm registry settings, and npm logs. No lockfile was fabricated.');
    process.exit(result.status && result.status !== 0 ? result.status : 1);
  }
} else if (mode === 'install') {
  if (!fs.existsSync(lockPath)) {
    console.error('package-lock.json is required. Run: npm run setup:lockfile');
    process.exit(2);
  }
  try { validateLockfile(); } catch (error) {
    console.error(`package-lock.json is invalid: ${error.message} Regenerate it before npm ci.`);
    process.exit(1);
  }
  const result = spawnSync(npm, ['ci', '--no-audit', '--no-fund'], {
    cwd: root, stdio: 'inherit', shell: process.platform === 'win32'
  });
  process.exit(result.status ?? 1);
} else {
  console.error('Usage: node scripts/setup/dependencies.mjs <check|lockfile|install>');
  process.exit(2);
}
