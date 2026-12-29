import { requireModulePermission } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { RegistrationStatus, DocumentStatus } from '@prisma/client';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';
const validStatuses = new Set(Object.values(RegistrationStatus));

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const access = await requireModulePermission('REGISTRATION', 'VIEW');
  if (!access.ok) {
    return NextResponse.json(
      { error: access.status === 401 ? 'Sesi login tidak valid atau telah berakhir.' : 'Anda tidak memiliki izin untuk tindakan ini.' },
      { status: access.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const staff = access.user;
  const params = request.nextUrl.searchParams;
  const q = (params.get('q') ?? '').trim().slice(0, 100);
  const rawStatus = params.get('status') ?? '';
  const status = validStatuses.has(rawStatus as RegistrationStatus) ? rawStatus as RegistrationStatus : undefined;
  const page = Math.max(1, Math.min(1000, Number(params.get('page') ?? 1) || 1));
  const pageSize = 20;
  const where = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [
      { registrationNumber: { contains: q, mode: 'insensitive' as const } },
      { applicant: { fullName: { contains: q, mode: 'insensitive' as const } } },
      { applicant: { nik: { contains: q } } },
      { applicant: { nisn: { contains: q } } },
    ] } : {}),
  };
  const [items, total, counts] = await Promise.all([
    prisma.registration.findMany({ where, orderBy: { submittedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
      select: { id: true, registrationNumber: true, status: true, submittedAt: true, wave: { select: { name: true } }, applicant: { select: { fullName: true, nik: true, nisn: true, phone: true } }, _count: { select: { documents: true } }, documents: { select: { status: true } } } }),
    prisma.registration.count({ where }),
    prisma.registration.groupBy({ by: ['status'], _count: { _all: true } }),
  ]);
  return NextResponse.json({ items: items.map(({ documents, ...item }) => ({ ...item, documentSummary: {
    total: documents.length,
    approved: documents.filter((d) => d.status === DocumentStatus.APPROVED).length,
    pending: documents.filter((d) => d.status === DocumentStatus.PENDING).length,
    needsRevision: documents.filter((d) => d.status === DocumentStatus.NEEDS_REVISION).length,
    rejected: documents.filter((d) => d.status === DocumentStatus.REJECTED).length,
  } })), total, page, pageSize, counts, viewerRole: staff.role }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}
