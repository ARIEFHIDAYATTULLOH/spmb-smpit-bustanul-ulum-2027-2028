import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('Finance ledger schema is append-only by unique payment event and has restrictive payment relation', () => {
  const schema = read('prisma/schema.prisma');
  assert.match(schema, /enum FinanceLedgerEventType[\s\S]*PAYMENT_VERIFIED[\s\S]*PAYMENT_VOIDED/);
  assert.match(schema, /@@unique\(\[paymentId, eventType\]\)/);
  assert.match(schema, /onDelete: Restrict/);
});

test('Payment verification creates positive ledger entry in the same serializable transaction', () => {
  const source = read('src/app/api/admin/finance/payments/[paymentId]/route.ts');
  assert.match(source, /eventType: 'PAYMENT_VERIFIED'/);
  assert.match(source, /amount: payment\.amount/);
  assert.match(source, /runSerializableFinanceTransaction/);
});

test('Payment void creates negative reversal entry and retains original ledger event', () => {
  const source = read('src/app/api/admin/finance/payments/[paymentId]/route.ts');
  assert.match(source, /eventType: 'PAYMENT_VOIDED'/);
  assert.match(source, /amount: payment\.amount\.mul\(-1\)/);
  assert.match(source, /where: \{ id: paymentId, status: 'VERIFIED' \}/);
});

test('Reconciliation endpoint is read-only and flags legacy or missing ledger entries', () => {
  const source = read('src/app/api/admin/finance/reconciliation/route.ts');
  assert.match(source, /authorizeApiModule\('REPORTS', 'VIEW'\)/);
  assert.match(source, /legacyVerifiedWithoutLedger/);
  assert.match(source, /missingVoidReversals/);
  assert.match(source, /orphanedLedgerEntries/);
  assert.doesNotMatch(source, /\.create\(|\.update\(|\.delete\(/);
});

test('BUILD 25 migration creates unique ledger event key and all foreign keys', () => {
  const sql = read('prisma/migrations/20261117000000_initial_baseline/migration.sql');
  assert.match(sql, /CREATE UNIQUE INDEX "FinanceLedgerEntry_paymentId_eventType_key"/);
  assert.match(sql, /FinanceLedgerEntry_paymentId_fkey" FOREIGN KEY \("paymentId"\) REFERENCES "PaymentTransaction"\("id"\) ON DELETE RESTRICT/);
  assert.match(sql, /FinanceLedgerEntry_registrationId_fkey" FOREIGN KEY \("registrationId"\) REFERENCES "Registration"\("id"\) ON DELETE RESTRICT/);
  assert.match(sql, /FinanceLedgerEntry_actorId_fkey" FOREIGN KEY \("actorId"\) REFERENCES "User"\("id"\) ON DELETE SET NULL/);
});
