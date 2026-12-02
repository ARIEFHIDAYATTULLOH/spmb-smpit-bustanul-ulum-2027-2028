#!/usr/bin/env node
/** BUILD 37: guided, fail-fast dependency bootstrap and Prisma preflight. */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const mode = process.argv[2] || 'doctor';
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const lockPath = path.join(root, 'package-lock.json');
const modulesPath = path.join(root, 'node_modules');
const prismaCli = path.join(modulesPath, 'prisma', 'build', 'index.js');

function run(command, args, label, env = process.env) {
  console.log(`\n[RUN] ${label}`);
  const result = spawnSync(command, args, {
   cwd: root, stdio: 'inherit',
shell: process.platform === 'win32' && command.toLowerCase().endsWith('.cmd'),
env,
  });
  if (result.error) console.error(`[ERROR] ${result.error.message}`);
  return result.status === 0;
}

function inspectLock() {
  if (!fs.existsSync(lockPath)) return { ok: false, reason: 'package-lock.json belum ada' };
  try {
    const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
    if (lock.name !== pkg.name || lock.version !== pkg.version || lock.lockfileVersion < 3 || !lock.packages?.['']) {
      return { ok: false, reason: 'Identitas atau format lockfile tidak cocok' };
    }
    const rootPackage = lock.packages[''];
    for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      const expected = pkg[section] || {};
      const actual = rootPackage[section] || {};
      if (JSON.stringify(Object.keys(expected).sort().map(k => [k, expected[k]])) !== JSON.stringify(Object.keys(actual).sort().map(k => [k, actual[k]]))) {
        return { ok: false, reason: `Bagian ${section} tidak sama dengan package.json` };
      }
    }
    return { ok: true, reason: `lockfileVersion ${lock.lockfileVersion}` };
  } catch (error) {
    return { ok: false, reason: `JSON tidak valid: ${error.message}` };
  }
}

function doctor() {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  const npmVersion = spawnSync(npm, ['--version'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
  const npmMajor = npmVersion.status === 0 ? Number(npmVersion.stdout.trim().split('.')[0]) : 0;
  const lock = inspectLock();
  const checks = [
    ['Node.js >=22', nodeMajor >= 22, process.version],
    ['npm >=10', npmMajor >= 10, npmVersion.status === 0 ? `v${npmVersion.stdout.trim()}` : 'npm tidak ditemukan'],
    ['package-lock.json', lock.ok, lock.reason],
    ['node_modules', fs.existsSync(modulesPath), fs.existsSync(modulesPath) ? 'folder dependensi tersedia' : 'belum terpasang'],
    ['Prisma CLI lokal', fs.existsSync(prismaCli), fs.existsSync(prismaCli) ? 'CLI tersedia' : 'belum terpasang'],
  ];
  console.log('SPMB BUILD 37 | INSTALLATION DOCTOR (READ-ONLY)');
  for (const [label, ok, detail] of checks) console.log(`${ok ? '[PASS]' : '[BLOCKED]'} ${label}: ${detail}`);
  const pass = checks.filter(x => x[1]).length;
  console.log(`\nHasil: ${pass}/${checks.length} pemeriksaan lulus.`);
  console.log('Mode doctor tidak mengubah file, menghubungi registry, atau membuka koneksi database.');
  return checks.every(x => x[1]);
}

if (mode === 'help' || mode === '--help') {
  console.log('Perintah BUILD 37:');
  console.log('  npm run setup:doctor     Pemeriksaan lokal read-only');
  console.log('  npm run setup:bootstrap  Lockfile -> npm ci -> Prisma validate/generate -> baseline preview');
  console.log('Bootstrap memerlukan akses npm registry. Tidak menjalankan migrate deploy dan tidak mengubah database.');
  process.exit(0);
}
if (mode === 'doctor') process.exit(doctor() ? 0 : 2);
if (mode !== 'bootstrap') {
  console.error('Mode tidak dikenal. Gunakan doctor, bootstrap, atau --help.');
  process.exit(2);
}

console.log('SPMB BUILD 37 | GUIDED BOOTSTRAP');
console.log('Tahap: dependency lock -> install -> Prisma validate/generate -> baseline SQL preview.');
console.log('Tidak ada perintah migrasi database yang dijalankan.');
if (Number(process.versions.node.split('.')[0]) < 22) {
  console.error('BLOCKED: Node.js >=22 diperlukan.'); process.exit(2);
}
const npmVersion = spawnSync(npm, ['--version'], { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
if (npmVersion.status !== 0 || Number(npmVersion.stdout.trim().split('.')[0]) < 10) {
  console.error('BLOCKED: npm >=10 diperlukan.'); process.exit(2);
}
if (!inspectLock().ok) {
  if (!run(process.execPath, ['scripts/setup/dependencies.mjs', 'lockfile'], 'Membuat package-lock.json')) {
    console.error('\nBOOTSTRAP_STOP: lockfile belum berhasil dibuat. Periksa koneksi internet, DNS, proxy, atau registry npm.');
    process.exit(3);
  }
}
if (!inspectLock().ok) {
  console.error('BOOTSTRAP_STOP: package-lock.json tidak lolos pemeriksaan konsistensi.'); process.exit(4);
}
if (!run(process.execPath, ['scripts/setup/dependencies.mjs', 'install'], 'Memasang dependency dengan npm ci')) process.exit(5);
if (!fs.existsSync(prismaCli)) {
  console.error('BOOTSTRAP_STOP: Prisma CLI tidak ditemukan setelah npm ci.'); process.exit(6);
}
const safeDb = 'postgresql://spmb_build37_validation:validation-only@127.0.0.1:5432/spmb_validation_only?schema=public';
const safeEnv = { ...process.env, DATABASE_URL: safeDb, DIRECT_URL: safeDb };
if (!run(npm, ['run', 'db:validate'], 'Validasi schema Prisma (tanpa koneksi DB)', safeEnv)) process.exit(7);
if (!run(npm, ['run', 'db:generate'], 'Generate Prisma Client', safeEnv)) process.exit(8);
if (!run(process.execPath, ['scripts/db/create-baseline.mjs'], 'Preview SQL baseline (tidak memasang migrasi)', safeEnv)) process.exit(9);
console.log('\nBUILD37_BOOTSTRAP_PASS');
console.log('Dependensi terpasang, Prisma tervalidasi, dan preview baseline dibuat. Database tetap tidak disentuh.');
