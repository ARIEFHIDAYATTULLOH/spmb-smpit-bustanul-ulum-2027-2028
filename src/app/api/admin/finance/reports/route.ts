import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
const allowed = ['SUPER_ADMIN', 'ADMIN', 'PANITIA'];

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REPORTS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !allowed.includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses laporan keuangan.' }, { status: 403 });
  const fromRaw = request.nextUrl.searchParams.get('from');
  const toRaw = request.nextUrl.searchParams.get('to');
  const academicYearId = request.nextUrl.searchParams.get('academicYearId') || undefined;
  const from = fromRaw ? new Date(`${fromRaw}T00:00:00.000+07:00`) : new Date(new Date().getFullYear(), 0, 1);
  const to = toRaw ? new Date(`${toRaw}T23:59:59.999+07:00`) : new Date();
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to || to.getTime() - from.getTime() > 366 * 3 * 86400000) return NextResponse.json({ error: 'Rentang tanggal tidak valid atau melebihi tiga tahun.' }, { status: 400 });

  const [years, rows] = await Promise.all([
    prisma.academicYear.findMany({ orderBy: [{ isActive: 'desc' }, { code: 'desc' }], select: { id: true, code: true, isActive: true } }),
    prisma.paymentTransaction.findMany({
      where: {
        paidAt: { gte: from, lte: to },
        ...(academicYearId ? { registration: { academicYearId } } : {}),
      },
      include: { registration: { include: { applicant: { select: { fullName: true } } } }, verifier: { select: { name: true } } },
      orderBy: { paidAt: 'desc' },
    }),
  ]);
  const components = ['SPP', 'BUILDING', 'PANGKAL'] as const;
  const statuses = ['VERIFIED', 'PENDING_VERIFICATION', 'REJECTED', 'VOIDED'] as const;
  const summary = Object.fromEntries(components.map((component) => [component, Object.fromEntries(statuses.map((status) => [status, rows.filter((r) => r.component === component && r.status === status).reduce((sum, r) => sum + Number(r.amount), 0)]))]));
  return NextResponse.json({
    range: { from: from.toISOString(), to: to.toISOString() },
    academicYearId: academicYearId ?? null,
    years,
    totals: { verified: rows.filter((r) => r.status === 'VERIFIED').reduce((s, r) => s + Number(r.amount), 0), pending: rows.filter((r) => r.status === 'PENDING_VERIFICATION').reduce((s, r) => s + Number(r.amount), 0), rejected: rows.filter((r) => r.status === 'REJECTED').reduce((s, r) => s + Number(r.amount), 0), voided: rows.filter((r) => r.status === 'VOIDED').reduce((s, r) => s + Number(r.amount), 0) },
    summary,
    rows: rows.map((r) => ({ id: r.id, receiptNumber: r.receiptNumber, registrationNumber: r.registration.registrationNumber, applicantName: r.registration.applicant.fullName, component: r.component, amount: Number(r.amount), status: r.status, method: r.method, paidAt: r.paidAt, verifiedAt: r.verifiedAt, verifiedBy: r.verifier?.name || null, reference: r.reference, voidReason: r.voidReason })),
  }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}
