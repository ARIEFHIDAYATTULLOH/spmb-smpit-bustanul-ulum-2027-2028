import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
import { runSerializableFinanceTransaction } from '@/lib/finance/serializable-transaction';

export const dynamic = 'force-dynamic';
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('VERIFY') }),
  z.object({ action: z.literal('REJECT'), reason: z.string().trim().min(3).max(500) }),
  z.object({ action: z.literal('VOID'), reason: z.string().trim().min(5).max(500) }),
]);

export async function PATCH(request: NextRequest, context: { params: Promise<{ paymentId: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'APPROVE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat memverifikasi pembayaran.' }, { status: 403 });
  const { paymentId } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Instruksi verifikasi tidak valid.' }, { status: 400 });
  const payment = await prisma.paymentTransaction.findUnique({ where: { id: paymentId }, include: { registration: { include: { feeAssessment: true } }, sppPeriods: true } });
  if (!payment) return NextResponse.json({ error: 'Pembayaran tidak ditemukan.' }, { status: 404 });

  try {
    if (parsed.data.action === 'VOID') {
      const reason = parsed.data.reason;
      if (payment.status !== 'VERIFIED') return NextResponse.json({ error: 'Hanya pembayaran terverifikasi yang dapat dikoreksi/dibatalkan.' }, { status: 409 });
      const changed = await runSerializableFinanceTransaction(async (tx) => {
        const result = await tx.paymentTransaction.updateMany({
          where: { id: paymentId, status: 'VERIFIED' },
          data: { status: 'VOIDED', voidReason: reason, voidedAt: new Date(), voidedById: session.user.id },
        });
        if (result.count !== 1) return false;
        await tx.paymentSppPeriod.deleteMany({ where: { paymentId } });
        await tx.financeLedgerEntry.create({ data: { paymentId, registrationId: payment.registrationId, actorId: session.user.id, eventType: 'PAYMENT_VOIDED', component: payment.component, amount: payment.amount.mul(-1), reference: payment.receiptNumber } });
        return true;
      });
      if (!changed) return NextResponse.json({ error: 'Status pembayaran sudah berubah. Muat ulang data sebelum mencoba lagi.' }, { status: 409 });
      await writeAuditLog({ actorId: session.user.id, action: 'PAYMENT_VOIDED', entityType: 'PaymentTransaction', entityId: paymentId, beforeData: { status: 'VERIFIED', amount: Number(payment.amount), component: payment.component }, afterData: { status: 'VOIDED', reason } });
      return NextResponse.json({ ok: true, status: 'VOIDED' });
    }

    if (payment.status !== 'PENDING_VERIFICATION') return NextResponse.json({ error: 'Hanya pembayaran menunggu verifikasi yang dapat diproses.' }, { status: 409 });

    if (parsed.data.action === 'REJECT') {
      const reason = parsed.data.reason;
      const changed = await runSerializableFinanceTransaction(async (tx) => {
        const result = await tx.paymentTransaction.updateMany({
          where: { id: paymentId, status: 'PENDING_VERIFICATION' },
          data: { status: 'REJECTED', rejectionReason: reason, verifiedById: session.user.id, verifiedAt: new Date() },
        });
        if (result.count !== 1) return false;
        await tx.paymentSppPeriod.deleteMany({ where: { paymentId } });
        return true;
      });
      if (!changed) return NextResponse.json({ error: 'Status pembayaran sudah berubah. Muat ulang data sebelum mencoba lagi.' }, { status: 409 });
      await writeAuditLog({ actorId: session.user.id, action: 'PAYMENT_REJECTED', entityType: 'PaymentTransaction', entityId: paymentId, beforeData: { status: payment.status }, afterData: { status: 'REJECTED', reason } });
      return NextResponse.json({ ok: true, status: 'REJECTED' });
    }

    const receiptNumber = `KWT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomUUID().slice(0, 8).toUpperCase()}`;
    const result = await runSerializableFinanceTransaction(async (tx) => {
      const claimed = await tx.paymentTransaction.updateMany({
        where: { id: paymentId, status: 'PENDING_VERIFICATION' },
        data: { status: 'VERIFIED', verifiedById: session.user.id, verifiedAt: new Date(), rejectionReason: null, receiptNumber },
      });
      if (claimed.count !== 1) return { conflict: true, settlementEligible: false };
      await tx.financeLedgerEntry.create({ data: { paymentId, registrationId: payment.registrationId, actorId: session.user.id, eventType: 'PAYMENT_VERIFIED', component: payment.component, amount: payment.amount, reference: receiptNumber } });
      const [assessment, payments] = await Promise.all([
        tx.feeAssessment.findUnique({ where: { registrationId: payment.registrationId } }),
        tx.paymentTransaction.findMany({ where: { registrationId: payment.registrationId, status: 'VERIFIED' }, include: { sppPeriods: true } }),
      ]);
      let settlementEligible = false;
      if (assessment) {
        const sum = (component: 'SPP' | 'BUILDING' | 'PANGKAL') => payments.filter((item) => item.component === component).reduce((total, item) => total + Number(item.amount), 0);
        const periods = new Set(payments.filter((item) => item.component === 'SPP').flatMap((item) => item.sppPeriods.map((period) => period.monthCode)));
        settlementEligible = sum('SPP') >= Number(assessment.sppAfterSpecial) && periods.size === 12 && sum('BUILDING') >= Number(assessment.buildingAfterSpecial) && sum('PANGKAL') >= Number(assessment.pangkalGross);
      }
      return { conflict: false, settlementEligible };
    });
    if (result.conflict) return NextResponse.json({ error: 'Pembayaran sudah diproses oleh petugas lain. Muat ulang data.' }, { status: 409 });
    await writeAuditLog({ actorId: session.user.id, action: 'PAYMENT_VERIFIED', entityType: 'PaymentTransaction', entityId: paymentId, beforeData: { status: payment.status }, afterData: { status: 'VERIFIED', settlementEligible: result.settlementEligible } });
    return NextResponse.json({ ok: true, status: 'VERIFIED', settlementEligible: result.settlementEligible });
  } catch (error) {
    const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code?: unknown }).code) : '';
    if (code === 'P2002') return NextResponse.json({ error: 'Nomor kuitansi atau constraint transaksi bertabrakan. Silakan coba kembali.' }, { status: 409 });
    return NextResponse.json({ error: 'Perubahan status pembayaran gagal disimpan. Muat ulang data dan coba kembali.' }, { status: 409 });
  }
}
