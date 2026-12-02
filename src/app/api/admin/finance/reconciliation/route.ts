import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
const allowed = ['SUPER_ADMIN', 'ADMIN', 'PANITIA'];
const components = ['SPP', 'BUILDING', 'PANGKAL'] as const;

export async function GET() {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REPORTS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !allowed.includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses rekonsiliasi.' }, { status: 403 });

  const [payments, entries] = await Promise.all([
    prisma.paymentTransaction.findMany({ select: { id: true, registrationId: true, component: true, amount: true, status: true, receiptNumber: true, paidAt: true } }),
    prisma.financeLedgerEntry.findMany({ select: { paymentId: true, component: true, amount: true, eventType: true, createdAt: true } }),
  ]);
  const ledgerPaymentIds = new Set(entries.map((entry) => entry.paymentId));
  const verified = payments.filter((payment) => payment.status === 'VERIFIED');
  const voided = payments.filter((payment) => payment.status === 'VOIDED');
  const legacyVerified = verified.filter((payment) => !entries.some((entry) => entry.paymentId === payment.id && entry.eventType === 'PAYMENT_VERIFIED'));
  const byComponent = Object.fromEntries(components.map((component) => {
    const verifiedAmount = verified.filter((p) => p.component === component).reduce((sum, p) => sum + Number(p.amount), 0);
    const voidedAmount = voided.filter((p) => p.component === component).reduce((sum, p) => sum + Number(p.amount), 0);
    const ledgerNet = entries.filter((e) => e.component === component).reduce((sum, e) => sum + Number(e.amount), 0);
    return [component, { verifiedAmount, voidedAmount, ledgerNet, difference: verifiedAmount - voidedAmount - ledgerNet }];
  }));
  const missingVoidReversals = voided.filter((payment) => !entries.some((entry) => entry.paymentId === payment.id && entry.eventType === 'PAYMENT_VOIDED'));
  const orphanedLedgerPayments = entries.filter((entry) => !payments.some((payment) => payment.id === entry.paymentId));
  const balanced = Object.values(byComponent).every((row) => Math.abs(row.difference) < 0.005);
  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    status: balanced && legacyVerified.length === 0 && missingVoidReversals.length === 0 && orphanedLedgerPayments.length === 0 ? 'BALANCED' : 'REVIEW_REQUIRED',
    totals: { paymentRecords: payments.length, ledgerEntries: entries.length, verifiedPayments: verified.length, voidedPayments: voided.length, legacyVerifiedWithoutLedger: legacyVerified.length, missingVoidReversals: missingVoidReversals.length, orphanedLedgerEntries: orphanedLedgerPayments.length, unledgeredPaymentIds: [...new Set(payments.filter((p) => !ledgerPaymentIds.has(p.id)).map((p) => p.id))] },
    byComponent,
    note: 'Pembayaran VERIFIED sebelum BUILD 25 memerlukan backfill terkontrol. Endpoint ini hanya membaca data dan tidak memperbaiki ledger otomatis.',
  });
}
