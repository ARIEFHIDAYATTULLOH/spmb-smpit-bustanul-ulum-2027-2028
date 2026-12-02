import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { DocumentStatus, Prisma } from '@prisma/client';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
const roles = ['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'];

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('VERIFICATION', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !roles.includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 403 });
  const q = request.nextUrl.searchParams;
  const search = (q.get('q') || '').trim().slice(0, 80);
  const requestedStatus = q.get('status') || 'ALL';
  const status: DocumentStatus | 'ALL' =
  Object.values(DocumentStatus).includes(requestedStatus as DocumentStatus)
    ? (requestedStatus as DocumentStatus)
    : 'ALL';
  const requestedArchived = q.get('archived') || 'ALL';
  const archived = ['ALL','YES','NO'].includes(requestedArchived) ? requestedArchived : 'ALL';
  const where: Prisma.ApplicantDocumentWhereInput = {
    ...(status !== 'ALL' ? { status } : {}),
    ...(archived === 'YES' ? { archivedAt: { not: null } } : archived === 'NO' ? { archivedAt: null } : {}),
    ...(search ? { OR: [
      { originalName: { contains: search, mode: 'insensitive' } },
      { registration: { registrationNumber: { contains: search, mode: 'insensitive' } } },
      { registration: { applicant: { fullName: { contains: search, mode: 'insensitive' } } } },
    ] } : {}),
  };
  const docs = await prisma.applicantDocument.findMany({
    where, orderBy: [{ archivedAt: 'desc' }, { uploadedAt: 'desc' }], take: 150,
    select: { id: true, type: true, originalName: true, mimeType: true, sizeBytes: true, status: true, uploadedAt: true, reviewedAt: true, archivedAt: true, archiveReason: true,
      registration: { select: { registrationNumber: true, applicant: { select: { fullName: true } }, academicYear: { select: { code: true } } } },
      archivedBy: { select: { name: true } } },
  });
  const counts = await prisma.applicantDocument.groupBy({ by: ['status'], _count: { _all: true } });
  const archivedCount = await prisma.applicantDocument.count({ where: { archivedAt: { not: null } } });
  return NextResponse.json({ documents: docs, counts, archivedCount, limit: 150 });
}
