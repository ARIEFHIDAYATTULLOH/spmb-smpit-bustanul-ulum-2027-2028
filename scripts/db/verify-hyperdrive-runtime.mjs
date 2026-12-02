import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const srcRoot = path.join(root, 'src');
const dbPath = path.join(srcRoot, 'lib', 'db.ts');
const dbSource = fs.readFileSync(dbPath, 'utf8');

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return /\.(?:ts|tsx)$/.test(entry.name) ? [fullPath] : [];
  });
}

const errors = [];
const files = walk(srcRoot);
let dbConsumerFiles = 0;
let localClientInitializers = 0;

if (!dbSource.includes("getCloudflareContext({ async: true })")) {
  errors.push('src/lib/db.ts belum mengambil Cloudflare request context secara async.');
}
if (!dbSource.includes('env.HYPERDRIVE.connectionString')) {
  errors.push('src/lib/db.ts tidak menggunakan HYPERDRIVE.connectionString.');
}
if (/globalThis\s+as|globalForPrisma|export\s+const\s+prisma\b/.test(dbSource)) {
  errors.push('Prisma Client global/module-level masih ditemukan di src/lib/db.ts.');
}

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const relative = path.relative(root, file);
  if (/import\s*\{\s*prisma\s*\}\s*from\s*['"]@\/lib\/db['"]/.test(source)) {
    errors.push(`${relative}: masih mengimpor prisma global dari @/lib/db.`);
  }
  if (/\bprisma\s*\./.test(source) && relative !== 'src/lib/db.ts') {
    dbConsumerFiles += 1;
    if (!source.includes("from '@/lib/db'") || !/const\s+prisma\s*=\s*await\s+getDb\(\)/.test(source)) {
      errors.push(`${relative}: pemakaian Prisma belum memiliki getDb() lokal.`);
    } else {
      localClientInitializers += 1;
    }
  }
}

if (dbConsumerFiles !== 58) {
  errors.push(`Jumlah modul pemakai Prisma berubah: ditemukan ${dbConsumerFiles}, baseline migrasi 58.`);
}

if (errors.length) {
  console.error('BUILD-49 HYPERDRIVE RUNTIME CHECK: FAIL');
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log('BUILD-49 HYPERDRIVE RUNTIME CHECK: PASS');
console.log(`Source files scanned: ${files.length}`);
console.log(`Prisma consumer modules: ${dbConsumerFiles}`);
console.log(`Modules with request-scoped getDb(): ${localClientInitializers}`);
console.log('Global Prisma singleton: not found');
console.log('Runtime connection: HYPERDRIVE.connectionString');
