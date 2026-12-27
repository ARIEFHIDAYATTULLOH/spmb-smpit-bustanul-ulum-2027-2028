import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { hashToken, randomToken } from '@/lib/auth/crypto';
import { writeAuditLog } from '@/lib/auth/audit';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ registrationNumber: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REGISTRATION', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const { registrationNumber } = await context.params;
  const item = await prisma.registration.findUnique({ where: { registrationNumber }, include: {
    academicYear: { select: { code: true } }, wave: { select: { name: true } },
    applicant: { include: { parents: true, previousSchool: true } },
    documents: { include: { reviewer: { select: { name: true } }, requirement: { select: { label: true, isRequired: true } } }, orderBy: { uploadedAt: 'desc' } },
    verificationLogs: { include: { actor: { select: { name: true, role: true } } }, orderBy: { createdAt: 'desc' }, take: 50 },
  } });
  if (!item) return NextResponse.json({ error: 'Pendaftar tidak ditemukan.' }, { status: 404 });
  return NextResponse.json({ item }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}

export async function POST(_request: Request, context: { params: Promise<{ registrationNumber: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('VERIFICATION', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Tidak memiliki akses untuk menerbitkan ulang kode akses.' }, { status: 403 });
  }

  const { registrationNumber } = await context.params;
  const registration = await prisma.registration.findUnique({
    where: { registrationNumber },
    select: { id: true, registrationNumber: true, applicant: { select: { fullName: true } } },
  });
  if (!registration) {
    return NextResponse.json({ error: 'Pendaftar tidak ditemukan.' }, { status: 404 });
  }

  const accessCode = randomToken(24);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await tx.registrationAccessToken.updateMany({
      where: { registrationId: registration.id, usedAt: null },
      data: { usedAt: now },
    });
    await tx.registrationAccessToken.create({
      data: {
        registrationId: registration.id,
        tokenHash: hashToken(accessCode),
        expiresAt,
      },
    });
    await tx.verificationLog.create({
      data: {
        registrationId: registration.id,
        actorId: session.user.id,
        action: 'ACCESS_CODE_REGENERATED',
        notes: 'Kode akses pendaftar diterbitkan ulang oleh petugas. Kode lama otomatis dinonaktifkan.',
      },
    });
  });

  await writeAuditLog({
    actorId: session.user.id,
    action: 'ACCESS_CODE_REGENERATED',
    entityType: 'Registration',
    entityId: registration.id,
    afterData: {
      registrationNumber: registration.registrationNumber,
      expiresAt: expiresAt.toISOString(),
    },
  });

  return NextResponse.json(
    {
      ok: true,
      registrationNumber: registration.registrationNumber,
      accessCode,
      expiresAt: expiresAt.toISOString(),
    },
    { status: 201, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
  );
}
