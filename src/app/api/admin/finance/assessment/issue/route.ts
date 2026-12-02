import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
import { z } from 'zod';

export const dynamic = 'force-dynamic';
const schema = z.object({ registrationNumber: z.string().trim().min(5).max(60) });

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat menerbitkan tagihan.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Nomor pendaftaran tidak valid.' }, { status: 400 });
  const registration = await prisma.registration.findUnique({ where: { registrationNumber: parsed.data.registrationNumber }, include: { feeAssessment: true } });
  if (!registration?.feeAssessment) return NextResponse.json({ error: 'Penilaian biaya belum dibuat.' }, { status: 404 });
  if (registration.feeAssessment.status === 'VOID') return NextResponse.json({ error: 'Tagihan sudah dibatalkan.' }, { status: 409 });
  if (registration.feeAssessment.status === 'ISSUED') return NextResponse.json({ ok: true, alreadyIssued: true });
  const issued = await prisma.feeAssessment.update({ where: { registrationId: registration.id }, data: { status: 'ISSUED', issuedAt: new Date() } });
  await writeAuditLog({ actorId: session.user.id, action: 'FEE_ASSESSMENT_ISSUED', entityType: 'FeeAssessment', entityId: issued.id, afterData: { registrationNumber: registration.registrationNumber, amountDueAfterSpecial: Number(issued.amountDueAfterSpecial) } });
  return NextResponse.json({ ok: true, issuedAt: issued.issuedAt });
}
