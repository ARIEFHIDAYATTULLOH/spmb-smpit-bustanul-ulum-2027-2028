#!/usr/bin/env node
import { randomUUID } from 'node:crypto';

const requiredFlag = process.env.SPMB_QA_ALLOW_DATABASE_TESTS === '1';
const rawUrl = process.env.DATABASE_URL;

function fail(message, code = 2) {
  console.error(`POSTGRES_TRANSACTION_QA_FAIL: ${message}`);
  process.exit(code);
}

function validateTarget(value) {
  if (!value) fail('DATABASE_URL belum diatur.');
  let parsed;
  try { parsed = new URL(value); } catch { fail('DATABASE_URL bukan URL PostgreSQL yang valid.'); }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) fail('Hanya PostgreSQL yang diizinkan.');
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, '')).toLowerCase();
  if (!/(^|[_-])(test|qa)([_-]|$)/.test(database)) {
    fail(`Database '${database}' tidak memiliki penanda test/qa. Gunakan database disposable seperti sikeu_spmb_test.`);
  }
  if (/(prod|production|live|utama)/.test(database)) fail('Target tampak seperti database produksi; pengujian dibatalkan.');
  if (!requiredFlag) fail('Untuk mengizinkan uji database, set SPMB_QA_ALLOW_DATABASE_TESTS=1 secara eksplisit.');
  return database;
}

if (process.argv.includes('--help')) {
  console.log('PostgreSQL transaction QA (destructive only to uniquely named temporary QA tables).');
  console.log('Required: DATABASE_URL pointing to a disposable *_test or *_qa database.');
  console.log('Required opt-in: SPMB_QA_ALLOW_DATABASE_TESTS=1');
  console.log('Runs rollback, commit, unique constraint, and foreign-key rollback checks.');
  process.exit(0);
}

const databaseName = validateTarget(rawUrl);
let prisma;
const suffix = randomUUID().replaceAll('-', '').slice(0, 16);
const parentTable = `spmb_qa_parent_${suffix}`;
const childTable = `spmb_qa_child_${suffix}`;
const rollbackTable = `spmb_qa_rollback_${suffix}`;
const q = (name) => `public."${name}"`;

try {
  const [{ PrismaClient }, { PrismaPg }] = await Promise.all([
  import('@prisma/client'),
  import('@prisma/adapter-pg'),
]);

prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: rawUrl,
  }),
});
  await prisma.$queryRaw`SELECT 1`;
  console.log(`[1/4] Connected to explicitly approved QA database: ${databaseName}`);

  let rollbackObserved = false;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`CREATE TABLE ${q(rollbackTable)} (id INTEGER PRIMARY KEY, note TEXT NOT NULL)`);
      await tx.$executeRawUnsafe(`INSERT INTO ${q(rollbackTable)} (id, note) VALUES (1, 'must rollback')`);
      throw new Error('SPMB_QA_EXPECTED_ROLLBACK');
    });
  } catch (error) {
    rollbackObserved = String(error?.message || error).includes('SPMB_QA_EXPECTED_ROLLBACK');
  }
  if (!rollbackObserved) throw new Error('Rollback scenario did not fail with the expected sentinel.');
  const rollbackCheck = await prisma.$queryRawUnsafe('SELECT to_regclass($1)::text AS relation', `public.${rollbackTable}`);
  if (rollbackCheck[0]?.relation !== null) throw new Error('DDL/table remained after transaction rollback.');
  console.log('[1/4] Transaction rollback: PASS');

  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`CREATE TABLE ${q(parentTable)} (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE)`);
    await tx.$executeRawUnsafe(`CREATE TABLE ${q(childTable)} (id INTEGER PRIMARY KEY, parent_id INTEGER NOT NULL REFERENCES ${q(parentTable)}(id))`);
    await tx.$executeRawUnsafe(`INSERT INTO ${q(parentTable)} (id, code) VALUES (1, 'PARENT-1')`);
    await tx.$executeRawUnsafe(`INSERT INTO ${q(childTable)} (id, parent_id) VALUES (1, 1)`);
  });
  const committed = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS count FROM ${q(childTable)}`);
  if (committed[0]?.count !== 1) throw new Error('Committed row was not visible after transaction.');
  console.log('[2/4] Transaction commit and related-row persistence: PASS');

  let uniqueRejected = false;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`INSERT INTO ${q(parentTable)} (id, code) VALUES (2, 'PARENT-1')`);
    });
  } catch { uniqueRejected = true; }
  if (!uniqueRejected) throw new Error('Unique constraint did not reject duplicate value.');
  const uniqueCount = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS count FROM ${q(parentTable)}`);
  if (uniqueCount[0]?.count !== 1) throw new Error('Unique constraint failure changed committed parent rows.');
  console.log('[3/4] Unique constraint and failed-write rollback: PASS');

  let foreignKeyRejected = false;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`INSERT INTO ${q(childTable)} (id, parent_id) VALUES (2, 999999)`);
    });
  } catch { foreignKeyRejected = true; }
  if (!foreignKeyRejected) throw new Error('Foreign-key constraint did not reject orphan row.');
  const childCount = await prisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS count FROM ${q(childTable)}`);
  if (childCount[0]?.count !== 1) throw new Error('Foreign-key failure changed committed child rows.');
  console.log('[4/4] Foreign-key constraint and failed-write rollback: PASS');

  console.log('POSTGRES_TRANSACTION_QA_PASS: 4 transaction integrity scenarios passed.');
} catch (error) {
  console.error(`POSTGRES_TRANSACTION_QA_FAIL: ${error?.message || error}`);
  process.exitCode = 1;
} finally {
  if (prisma) {
    try { await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS ${q(childTable)}, ${q(parentTable)}, ${q(rollbackTable)} CASCADE`); }
    catch (error) { console.error(`Cleanup warning: ${error?.message || error}`); }
    await prisma.$disconnect();
  }
}
