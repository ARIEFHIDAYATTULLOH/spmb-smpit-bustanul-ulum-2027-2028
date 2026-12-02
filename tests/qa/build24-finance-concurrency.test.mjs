import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('Finance write helper uses serializable isolation and bounded P2034 retry', () => {
  const source = read('src/lib/finance/serializable-transaction.ts');
  assert.match(source, /TransactionIsolationLevel\.Serializable/);
  assert.match(source, /code !== 'P2034'/);
  assert.match(source, /maxAttempts = 3/);
  assert.match(source, /timeout: 10_000/);
});

test('Payment creation rechecks assessment and amount inside serializable transaction', () => {
  const source = read('src/app/api/admin/finance/payments/route.ts');
  assert.match(source, /runSerializableFinanceTransaction\(async \(tx\)/);
  assert.match(source, /tx\.registration\.findUnique/);
  assert.match(source, /tx\.paymentTransaction\.aggregate/);
  assert.match(source, /tx\.paymentSppPeriod\.findMany/);
  assert.match(source, /SPMB_FINANCE_AMOUNT_EXCEEDS_REMAINING/);
});

test('SPP month conflicts remain protected by unique database constraint', () => {
  const schema = read('prisma/schema.prisma');
  assert.match(schema, /@@unique\(\[registrationId, monthCode\]\)/);
  const source = read('src/app/api/admin/finance/payments/route.ts');
  assert.match(source, /code === 'P2002'/);
});

test('Payment status transitions use conditional atomic updateMany claims', () => {
  const source = read('src/app/api/admin/finance/payments/[paymentId]/route.ts');
  assert.match(source, /where: \{ id: paymentId, status: 'PENDING_VERIFICATION' \}/);
  assert.match(source, /where: \{ id: paymentId, status: 'VERIFIED' \}/);
  assert.match(source, /claimed\.count !== 1/);
  assert.match(source, /result\.count !== 1/);
});

test('Payment rejection and void release SPP periods in the same transaction', () => {
  const source = read('src/app/api/admin/finance/payments/[paymentId]/route.ts');
  assert.equal((source.match(/tx\.paymentSppPeriod\.deleteMany/g) || []).length, 2);
  assert.match(source, /runSerializableFinanceTransaction/);
});

test('Finance concurrency guide documents retry, conflict, and no external side effects in retried callbacks', () => {
  const guide = read('docs/BUILD-24-FINANCE-CONCURRENCY.md');
  assert.match(guide, /SERIALIZABLE/);
  assert.match(guide, /P2034/);
  assert.match(guide, /Do not put email, WhatsApp/i);
  assert.match(guide, /PostgreSQL.*QA/i);
});
