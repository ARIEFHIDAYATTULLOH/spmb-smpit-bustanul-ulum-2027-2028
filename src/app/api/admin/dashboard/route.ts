import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';
const roles = ['SUPER_ADMIN', 'ADMIN', 'PANITIA', 'VERIFIKATOR'];

function parseDate(value: string | null, end = false) {
  if (!value) return null;
  const date = new Date(`${value}T${end ? '23:59:59.999' : '00:00:00.000'}+07:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('DASHBOARD', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !roles.includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses dashboard.' }, { status: 403 });

  const params = request.nextUrl.searchParams;
  const academicYearId = params.get('academicYearId') || undefined;
  const waveId = params.get('waveId') || undefined;
  const from = parseDate(params.get('from'));
  const to = parseDate(params.get('to'), true);
  if ((params.get('from') && !from) || (params.get('to') && !to) || (from && to && from > to)) return NextResponse.json({ error: 'Filter tanggal tidak valid.' }, { status: 400 });

  const years = await prisma.academicYear.findMany({ select: { id: true, code: true, name: true, isActive: true }, orderBy: { code: 'desc' } });
  const selectedYear = academicYearId || years.find((y) => y.isActive)?.id || years[0]?.id;
  const waves = selectedYear ? await prisma.registrationWave.findMany({ where: { academicYearId: selectedYear }, select: { id: true, code: true, name: true, status: true }, orderBy: { sortOrder: 'asc' } }) : [];
  const registrationWhere = {
    ...(selectedYear ? { academicYearId: selectedYear } : {}),
    ...(waveId ? { waveId } : {}),
    ...(from || to ? { submittedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
  };
  const registrationDateWhere = from || to ? { submittedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {};
  const [
    totalRegistrations, registrationGroups, waveGroups, recentRegistrations,
    documentGroups, selectionGroups, paymentGroups, paymentAggregate,
    monthRegistrations, totalQuota, acceptedPublished, paymentRecent,
  ] = await Promise.all([
    prisma.registration.count({ where: registrationWhere }),
    prisma.registration.groupBy({ by: ['status'], where: registrationWhere, _count: { _all: true } }),
    prisma.registrationWave.findMany({ where: { ...(selectedYear ? { academicYearId: selectedYear } : {}), ...(waveId ? { id: waveId } : {}) }, select: { id: true, name: true, quota: true, _count: { select: { registrations: { where: registrationDateWhere } } } }, orderBy: { sortOrder: 'asc' } }),
    prisma.registration.findMany({ where: registrationWhere, take: 8, orderBy: { submittedAt: 'desc' }, select: { registrationNumber: true, status: true, submittedAt: true, applicant: { select: { fullName: true } }, wave: { select: { name: true } } } }),
    prisma.applicantDocument.groupBy({ by: ['status'], where: { registration: registrationWhere }, _count: { _all: true } }),
    prisma.selectionResult.groupBy({ by: ['status'], where: { registration: registrationWhere }, _count: { _all: true } }),
    prisma.paymentTransaction.groupBy({ by: ['component', 'status'], where: { registration: { ...(selectedYear ? { academicYearId: selectedYear } : {}), ...(waveId ? { waveId } : {}) }, ...(from || to ? { paidAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) }, _sum: { amount: true }, _count: { _all: true } }),
    prisma.paymentTransaction.aggregate({ where: { status: 'VERIFIED', registration: { ...(selectedYear ? { academicYearId: selectedYear } : {}), ...(waveId ? { waveId } : {}) }, ...(from || to ? { paidAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) }, _sum: { amount: true } }),
    prisma.registration.findMany({ where: { ...(selectedYear ? { academicYearId: selectedYear } : {}), ...(waveId ? { waveId } : {}), ...registrationDateWhere }, select: { submittedAt: true } }),
    selectedYear ? prisma.academicYear.findUnique({ where: { id: selectedYear }, select: { quotaTotal: true } }) : null,
    prisma.selectionResult.count({ where: { status: 'ACCEPTED', publishedAt: { not: null }, registration: registrationWhere } }),
    prisma.paymentTransaction.findMany({ where: { registration: { ...(selectedYear ? { academicYearId: selectedYear } : {}), ...(waveId ? { waveId } : {}) }, ...(from || to ? { paidAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) }, take: 8, orderBy: { paidAt: 'desc' }, select: { amount: true, component: true, status: true, paidAt: true, receiptNumber: true, registration: { select: { registrationNumber: true, applicant: { select: { fullName: true } } } } } }),
  ]);

  const monthMap = new Map<string, number>();
  for (const item of monthRegistrations) {
    const key = `${item.submittedAt.getFullYear()}-${String(item.submittedAt.getMonth() + 1).padStart(2, '0')}`;
    monthMap.set(key, (monthMap.get(key) || 0) + 1);
  }
  const months = [...monthMap.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count }));
  const sumByStatus = (groups: { status: string; _count: { _all: number } }[]) => Object.fromEntries(groups.map((g) => [g.status, g._count._all]));
  const paymentSummary = Object.fromEntries(['SPP', 'BUILDING', 'PANGKAL'].map((component) => [component, Object.fromEntries(['VERIFIED', 'PENDING_VERIFICATION', 'REJECTED', 'VOIDED'].map((status) => {
    const item = paymentGroups.find((g) => g.component === component && g.status === status);
    return [status, { amount: Number(item?._sum.amount || 0), count: item?._count._all || 0 }];
  }))]));
  const waveData = waveGroups.map((w) => ({ id: w.id, name: w.name, quota: w.quota, registrations: w._count.registrations }));
  return NextResponse.json({
    filters: { academicYearId: selectedYear || null, waveId: waveId || null, from: from?.toISOString() || null, to: to?.toISOString() || null },
    years, waves, totalRegistrations, quota: totalQuota?.quotaTotal ?? null,
    registration: sumByStatus(registrationGroups),
    documents: sumByStatus(documentGroups),
    selection: sumByStatus(selectionGroups),
    acceptedPublished,
    verifiedRevenue: Number(paymentAggregate._sum.amount || 0),
    paymentSummary, wavesSummary: waveData, monthlyRegistrations: months,
    recentRegistrations: recentRegistrations.map((r) => ({ ...r, submittedAt: r.submittedAt.toISOString() })),
    recentPayments: paymentRecent.map((p) => ({ amount: Number(p.amount), component: p.component, status: p.status, paidAt: p.paidAt.toISOString(), receiptNumber: p.receiptNumber, registrationNumber: p.registration.registrationNumber, applicantName: p.registration.applicant.fullName })),
  }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}
