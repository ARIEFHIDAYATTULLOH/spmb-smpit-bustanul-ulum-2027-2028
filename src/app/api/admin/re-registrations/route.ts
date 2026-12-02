import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const dynamic = 'force-dynamic';
const updateSchema = z.object({
  registrationId: z.string().min(1), status: z.enum(['IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  paymentRequired: z.boolean(), feeAmount: z.number().min(0).max(1000000000),
  paymentStatus: z.enum(['NOT_REQUIRED', 'UNPAID', 'PENDING_VERIFICATION', 'PAID', 'REJECTED']),
  paymentReference: z.string().trim().max(120).optional().default(''),
  paymentNotes: z.string().trim().max(1000).optional().default(''), notes: z.string().trim().max(1000).optional().default(''),
});

export async function GET() {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REREGISTRATION', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(session.user.role)) return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
  const year = await prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true, code: true } });
  if (!year) return NextResponse.json({ year: null, items: [] });
  const items = await prisma.registration.findMany({
    where: { academicYearId: year.id, status: { in: ['ACCEPTED', 'RE_REGISTERED'] }, selectionResult: { is: { publishedAt: { not: null }, status: 'ACCEPTED' } } },
    orderBy: { submittedAt: 'asc' }, take: 1000,
    include: { applicant: { select: { fullName: true, nisn: true, phone: true } }, reRegistration: true },
  });
  return NextResponse.json({ year: year.code, items: items.map((item) => ({
    id: item.id, registrationNumber: item.registrationNumber, name: item.applicant.fullName, nisn: item.applicant.nisn, phone: item.applicant.phone,
    status: item.reRegistration?.status ?? 'NOT_STARTED', paymentRequired: item.reRegistration?.paymentRequired ?? false,
    feeAmount: item.reRegistration?.feeAmount.toString() ?? '0', paymentStatus: item.reRegistration?.paymentStatus ?? 'NOT_REQUIRED',
    paymentReference: item.reRegistration?.paymentReference ?? '', paymentNotes: item.reRegistration?.paymentNotes ?? '', notes: item.reRegistration?.notes ?? '',
  })) });
}

export async function PATCH(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REREGISTRATION', 'APPROVE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat mengubah status daftar ulang.' }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data perubahan tidak valid.' }, { status: 400 });
  const input = parsed.data;
  const registration = await prisma.registration.findUnique({ where: { id: input.registrationId }, include: { selectionResult: true, applicant: { select: { fullName: true } } } });
  if (!registration || !['ACCEPTED', 'RE_REGISTERED'].includes(registration.status) || registration.selectionResult?.status !== 'ACCEPTED' || !registration.selectionResult.publishedAt) return NextResponse.json({ error: 'Calon siswa belum memiliki hasil diterima yang sudah diumumkan.' }, { status: 409 });
  if (input.paymentRequired && input.feeAmount <= 0) return NextResponse.json({ error: 'Nominal biaya harus lebih dari nol jika biaya daftar ulang diberlakukan.' }, { status: 400 });
  if (!input.paymentRequired && input.paymentStatus !== 'NOT_REQUIRED') return NextResponse.json({ error: 'Status pembayaran harus NOT_REQUIRED jika tidak ada biaya.' }, { status: 400 });
  if (input.status === 'COMPLETED' && input.paymentRequired && input.paymentStatus !== 'PAID') return NextResponse.json({ error: 'Daftar ulang belum dapat diselesaikan sebelum pembayaran diverifikasi lunas.' }, { status: 409 });
  const before = await prisma.reRegistration.findUnique({ where: { registrationId: registration.id } });
  const saved = await prisma.reRegistration.upsert({
    where: { registrationId: registration.id },
    create: { registrationId: registration.id, status: input.status, paymentRequired: input.paymentRequired, feeAmount: input.paymentRequired ? input.feeAmount : 0, paymentStatus: input.paymentRequired ? input.paymentStatus : 'NOT_REQUIRED', paymentReference: input.paymentReference || null, paymentNotes: input.paymentNotes || null, notes: input.notes || null, reviewerId: session.user.id, reviewedAt: new Date(), startedAt: new Date(), completedAt: input.status === 'COMPLETED' ? new Date() : null },
    update: { status: input.status, paymentRequired: input.paymentRequired, feeAmount: input.paymentRequired ? input.feeAmount : 0, paymentStatus: input.paymentRequired ? input.paymentStatus : 'NOT_REQUIRED', paymentReference: input.paymentReference || null, paymentNotes: input.paymentNotes || null, notes: input.notes || null, reviewerId: session.user.id, reviewedAt: new Date(), completedAt: input.status === 'COMPLETED' ? new Date() : null },
  });
  if (input.status === 'COMPLETED') await prisma.registration.update({ where: { id: registration.id }, data: { status: 'RE_REGISTERED' } });
  else if (registration.status === 'RE_REGISTERED') await prisma.registration.update({ where: { id: registration.id }, data: { status: 'ACCEPTED' } });
  await writeAuditLog({ actorId: session.user.id, action: 'RE_REGISTRATION_UPDATED', entityType: 'ReRegistration', entityId: saved.id, afterData: { registrationNumber: registration.registrationNumber, applicant: registration.applicant.fullName, status: input.status, paymentRequired: input.paymentRequired, feeAmount: input.feeAmount, paymentStatus: input.paymentStatus, previousStatus: before?.status ?? 'NOT_STARTED' } });
  return NextResponse.json({ ok: true });
}
