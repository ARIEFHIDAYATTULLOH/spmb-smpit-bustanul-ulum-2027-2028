import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { PaymentComponent, PaymentMethod, Prisma } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
import { runSerializableFinanceTransaction } from '@/lib/finance/serializable-transaction';

export const dynamic = 'force-dynamic';
const createSchema = z.object({
  registrationNumber: z.string().trim().min(5).max(60),
  component: z.nativeEnum(PaymentComponent),
  amount: z.number().finite().positive().max(1_000_000_000_000),
  method: z.nativeEnum(PaymentMethod),
  reference: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  sppMonths: z.array(z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)).max(12).default([]),
});
const asNumber = (value: Prisma.Decimal | number) => Number(value);
const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function academicMonths(code: string) {
  const match = /^(\d{4})\/(\d{4})$/.exec(code);
  if (!match) return [];
  const start = Number(match[1]);
  const end = Number(match[2]);
  if (end !== start + 1) return [];
  return Array.from({ length: 12 }, (_, i) => {
    const month = (6 + i) % 12 + 1;
    const year = month >= 7 ? start : end;
    return `${year}-${String(month).padStart(2, '0')}`;
  });
}

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses ke pembayaran.' }, { status: 403 });
  const registrationNumber = request.nextUrl.searchParams.get('registrationNumber')?.trim();
  if (!registrationNumber) return NextResponse.json({ error: 'Masukkan nomor pendaftaran.' }, { status: 400 });
  const registration = await prisma.registration.findUnique({
    where: { registrationNumber },
    include: { applicant: { select: { fullName: true } }, feeAssessment: true, payments: { include: { sppPeriods: true, verifier: { select: { name: true } } }, orderBy: { createdAt: 'desc' } } },
  });
  if (!registration || !registration.feeAssessment) return NextResponse.json({ error: 'Pendaftar atau penilaian biaya belum ditemukan.' }, { status: 404 });
  const payments = registration.payments;
  const total = (component: PaymentComponent, statuses: string[]) => money(payments.filter((p) => p.component === component && statuses.includes(p.status)).reduce((sum, p) => sum + asNumber(p.amount), 0));
  const verifiedSppPeriods = [...new Set(payments.filter((p) => p.component === 'SPP' && p.status === 'VERIFIED').flatMap((p) => p.sppPeriods.map((period) => period.monthCode)))].sort();
  const a = registration.feeAssessment;
  const paid = { SPP: total('SPP', ['VERIFIED']), BUILDING: total('BUILDING', ['VERIFIED']), PANGKAL: total('PANGKAL', ['VERIFIED']) };
  const pending = { SPP: total('SPP', ['PENDING_VERIFICATION']), BUILDING: total('BUILDING', ['PENDING_VERIFICATION']), PANGKAL: total('PANGKAL', ['PENDING_VERIFICATION']) };
  const due = { SPP: asNumber(a.sppAfterSpecial), BUILDING: asNumber(a.buildingAfterSpecial), PANGKAL: asNumber(a.pangkalGross) };
  const remaining = { SPP: Math.max(0, money(due.SPP - paid.SPP)), BUILDING: Math.max(0, money(due.BUILDING - paid.BUILDING)), PANGKAL: Math.max(0, money(due.PANGKAL - paid.PANGKAL)) };
  const settlementEligible = paid.SPP >= due.SPP && verifiedSppPeriods.length === 12 && paid.BUILDING >= due.BUILDING && paid.PANGKAL >= due.PANGKAL;
  return NextResponse.json({ registration: { id: registration.id, registrationNumber, applicantName: registration.applicant.fullName }, assessment: { id: a.id, status: a.status, academicYearCode: a.academicYearCode, due, amountDueAfterSpecial: asNumber(a.amountDueAfterSpecial), amountDueIfSettled: asNumber(a.amountDueIfSettled), settlementDiscountSpp: asNumber(a.settlementDiscountSpp), settlementDiscountBuilding: asNumber(a.settlementDiscountBuilding) }, paid, pending, remaining, verifiedSppPeriods, settlementEligible, payments: payments.map((p) => ({ id: p.id, component: p.component, amount: asNumber(p.amount), method: p.method, reference: p.reference, notes: p.notes, status: p.status, paidAt: p.paidAt, verifiedAt: p.verifiedAt, verifiedBy: p.verifier?.name ?? null, rejectionReason: p.rejectionReason, proofOriginalName: p.proofOriginalName, receiptNumber: p.receiptNumber, voidReason: p.voidReason, sppMonths: p.sppPeriods.map((period) => period.monthCode) })) });
}

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses untuk mencatat pembayaran.' }, { status: 403 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data pembayaran tidak valid.', details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  if (input.component !== 'SPP' && input.sppMonths.length > 0) return NextResponse.json({ error: 'Periode bulan hanya dapat diisi untuk pembayaran SPP.' }, { status: 400 });
  if (new Set(input.sppMonths).size !== input.sppMonths.length) return NextResponse.json({ error: 'Bulan SPP tidak boleh dipilih dua kali.' }, { status: 400 });
  const registration = await prisma.registration.findUnique({ where: { registrationNumber: input.registrationNumber }, include: { feeAssessment: true } });
  if (!registration?.feeAssessment) return NextResponse.json({ error: 'Penilaian biaya belum ditemukan.' }, { status: 404 });
  if (registration.feeAssessment.status !== 'ISSUED') return NextResponse.json({ error: 'Terbitkan tagihan terlebih dahulu sebelum mencatat pembayaran.' }, { status: 409 });
  const expectedMonths = academicMonths(registration.feeAssessment.academicYearCode);
  if (input.sppMonths.some((month) => !expectedMonths.includes(month))) return NextResponse.json({ error: 'Bulan SPP harus berada dalam tahun pelajaran tagihan.' }, { status: 400 });
  try {
    const payment = await runSerializableFinanceTransaction(async (tx) => {
      // Re-read the assessment and all relevant sums inside the serializable transaction.
      const currentRegistration = await tx.registration.findUnique({
        where: { id: registration.id },
        include: { feeAssessment: true },
      });
      if (!currentRegistration?.feeAssessment || currentRegistration.feeAssessment.status !== 'ISSUED') {
        throw new Error('SPMB_FINANCE_ASSESSMENT_NOT_ISSUED');
      }
      const currentAssessment = currentRegistration.feeAssessment;
      const currentAmountDue = input.component === 'SPP'
        ? asNumber(currentAssessment.sppAfterSpecial)
        : input.component === 'BUILDING'
          ? asNumber(currentAssessment.buildingAfterSpecial)
          : asNumber(currentAssessment.pangkalGross);
      const [existing, periodConflicts] = await Promise.all([
        tx.paymentTransaction.aggregate({
          where: { registrationId: registration.id, component: input.component, status: { in: ['VERIFIED', 'PENDING_VERIFICATION'] } },
          _sum: { amount: true },
        }),
        input.sppMonths.length
          ? tx.paymentSppPeriod.findMany({ where: { registrationId: registration.id, monthCode: { in: input.sppMonths } }, select: { monthCode: true } })
          : Promise.resolve([]),
      ]);
      if (periodConflicts.length) throw new Error(`SPMB_FINANCE_PERIOD_CONFLICT:${periodConflicts.map((p) => p.monthCode).join(',')}`);
      if (money(asNumber(existing._sum.amount ?? 0) + input.amount) > money(currentAmountDue)) {
        throw new Error('SPMB_FINANCE_AMOUNT_EXCEEDS_REMAINING');
      }
      return tx.paymentTransaction.create({
        data: {
          registrationId: registration.id,
          component: input.component,
          amount: new Prisma.Decimal(input.amount),
          method: input.method,
          reference: input.reference ?? null,
          notes: input.notes ?? null,
          sppPeriods: { create: input.sppMonths.map((monthCode) => ({ registrationId: registration.id, monthCode })) },
        },
        include: { sppPeriods: true },
      });
    });
    await writeAuditLog({ actorId: session.user.id, action: 'PAYMENT_RECORDED', entityType: 'PaymentTransaction', entityId: payment.id, afterData: { registrationNumber: input.registrationNumber, component: input.component, amount: input.amount, method: input.method, sppMonths: input.sppMonths } });
    return NextResponse.json({ ok: true, paymentId: payment.id, status: payment.status }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (message.startsWith('SPMB_FINANCE_PERIOD_CONFLICT:')) {
      return NextResponse.json({ error: `Periode SPP sudah tercatat: ${message.split(':')[1].replaceAll(',', ', ')}.` }, { status: 409 });
    }
    if (message === 'SPMB_FINANCE_AMOUNT_EXCEEDS_REMAINING') {
      return NextResponse.json({ error: 'Nominal pembayaran melebihi sisa tagihan komponen ini.' }, { status: 409 });
    }
    if (message === 'SPMB_FINANCE_ASSESSMENT_NOT_ISSUED') {
      return NextResponse.json({ error: 'Tagihan tidak lagi berstatus terbit.' }, { status: 409 });
    }
    if (typeof error === 'object' && error !== null && 'code' in error && (error as {code?: string}).code === 'P2002') {
      return NextResponse.json({ error: 'Periode SPP atau referensi pembayaran sudah tercatat.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Pembayaran gagal dicatat karena konflik transaksi. Silakan muat ulang dan coba kembali.' }, { status: 409 });
  }
}
