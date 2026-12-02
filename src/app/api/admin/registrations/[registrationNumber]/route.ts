import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { requireStaff } from '@/lib/auth/authorization';

export const dynamic = 'force-dynamic';
export async function GET(_request: Request, context: { params: Promise<{ registrationNumber: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REGISTRATION', 'VIEW');
  if (permissionDenied) return permissionDenied;
  await requireStaff(['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR']);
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
