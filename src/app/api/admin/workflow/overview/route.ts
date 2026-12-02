import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { getCurrentStaff } from '@/lib/auth/session';
import { getDb } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const allowedRoles = ['SUPER_ADMIN', 'ADMIN', 'PANITIA', 'VERIFIKATOR'];

/** Read-only cross-module overview. Counts only; never exposes applicant or payment PII. */
export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('DASHBOARD', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !allowedRoles.includes(session.user.role)) {
    return NextResponse.json({ error: 'Tidak memiliki akses ringkasan alur kerja.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const requestedYear = request.nextUrl.searchParams.get('academicYearId');
    const years = await prisma.academicYear.findMany({
      select: { id: true, code: true, name: true, isActive: true },
      orderBy: { code: 'desc' },
    });
    const selectedYear = requestedYear
      ? years.find((year) => year.id === requestedYear)
      : years.find((year) => year.isActive) ?? years[0];
    if (requestedYear && !selectedYear) {
      return NextResponse.json({ error: 'Tahun pelajaran tidak ditemukan.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
    }
    if (!selectedYear) {
      return NextResponse.json({
        academicYear: null,
        checkedAt: new Date().toISOString(),
        stages: [],
        warnings: [{ code: 'NO_ACADEMIC_YEAR', severity: 'warning', count: 1, message: 'Tahun pelajaran belum dibuat.' }],
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    const yearId = selectedYear.id;
    const candidateStatuses = ['VERIFIED', 'IN_SELECTION', 'ACCEPTED', 'WAITLISTED', 'REJECTED', 'RE_REGISTERED'] as const;
    const [
      waves, registrationGroups, totalRegistrations, pendingDocuments, revisionDocuments,
      activeComponents, eligibleRegistrations, completedScores, undecidedResults,
      unpublishedDecisions, publishedAcceptedWithoutReregistration, reregistrationGroups,
      assessmentGroups, paymentGroups, verifiedPaymentsWithoutLedger, voidedPaymentsWithoutReversal,
      applicantsWithoutParent,
    ] = await Promise.all([
      prisma.registrationWave.count({ where: { academicYearId: yearId } }),
      prisma.registration.groupBy({ by: ['status'], where: { academicYearId: yearId }, _count: { _all: true } }),
      prisma.registration.count({ where: { academicYearId: yearId } }),
      prisma.applicantDocument.count({ where: { registration: { academicYearId: yearId }, status: 'PENDING' } }),
      prisma.applicantDocument.count({ where: { registration: { academicYearId: yearId }, status: 'NEEDS_REVISION' } }),
      prisma.selectionComponent.count({ where: { academicYearId: yearId, isActive: true } }),
      prisma.registration.count({ where: { academicYearId: yearId, status: { in: [...candidateStatuses] } } }),
      prisma.selectionScore.count({ where: { registration: { academicYearId: yearId, status: { in: [...candidateStatuses] } }, component: { academicYearId: yearId, isActive: true }, score: { not: null }, evaluatedAt: { not: null } } }),
      prisma.selectionResult.count({ where: { registration: { academicYearId: yearId }, status: 'UNDECIDED' } }),
      prisma.selectionResult.count({ where: { registration: { academicYearId: yearId }, status: { in: ['ACCEPTED', 'WAITLISTED', 'NOT_ACCEPTED'] }, publishedAt: null } }),
      prisma.registration.count({ where: { academicYearId: yearId, selectionResult: { is: { status: 'ACCEPTED', publishedAt: { not: null } } }, reRegistration: { is: null } } }),
      prisma.reRegistration.groupBy({ by: ['status'], where: { registration: { academicYearId: yearId } }, _count: { _all: true } }),
      prisma.feeAssessment.groupBy({ by: ['status'], where: { registration: { academicYearId: yearId } }, _count: { _all: true } }),
      prisma.paymentTransaction.groupBy({ by: ['status'], where: { registration: { academicYearId: yearId } }, _count: { _all: true }, _sum: { amount: true } }),
      prisma.paymentTransaction.count({ where: { registration: { academicYearId: yearId }, status: 'VERIFIED', ledgerEntries: { none: { eventType: 'PAYMENT_VERIFIED' } } } }),
      prisma.paymentTransaction.count({ where: { registration: { academicYearId: yearId }, status: 'VOIDED', ledgerEntries: { none: { eventType: 'PAYMENT_VOIDED' } } } }),
      prisma.registration.count({ where: { academicYearId: yearId, applicant: { parents: { none: {} } } } }),
    ]);

    const registration = Object.fromEntries(registrationGroups.map((row) => [row.status, row._count._all]));
    const reRegistration = Object.fromEntries(reregistrationGroups.map((row) => [row.status, row._count._all]));
    const assessment = Object.fromEntries(assessmentGroups.map((row) => [row.status, row._count._all]));
    const payments = Object.fromEntries(paymentGroups.map((row) => [row.status, { count: row._count._all, amount: Number(row._sum.amount ?? 0) }]));
    const expectedScores = eligibleRegistrations * activeComponents;
    const scoreCompletion = expectedScores === 0 ? 100 : Math.min(100, Math.round((completedScores / expectedScores) * 100));

    const warnings = [
      ...(pendingDocuments ? [{ code: 'DOCUMENTS_PENDING', severity: 'warning', count: pendingDocuments, message: 'Dokumen masih menunggu verifikasi.' }] : []),
      ...(revisionDocuments ? [{ code: 'DOCUMENTS_REVISION', severity: 'warning', count: revisionDocuments, message: 'Dokumen memerlukan perbaikan dari pendaftar.' }] : []),
      ...(undecidedResults ? [{ code: 'RESULTS_UNDECIDED', severity: 'warning', count: undecidedResults, message: 'Hasil seleksi belum diputuskan.' }] : []),
      ...(unpublishedDecisions ? [{ code: 'RESULTS_UNPUBLISHED', severity: 'warning', count: unpublishedDecisions, message: 'Keputusan seleksi belum dipublikasikan.' }] : []),
      ...(publishedAcceptedWithoutReregistration ? [{ code: 'REREGISTRATION_MISSING', severity: 'warning', count: publishedAcceptedWithoutReregistration, message: 'Calon murid diterima belum memiliki data daftar ulang.' }] : []),
      ...(verifiedPaymentsWithoutLedger ? [{ code: 'PAYMENT_LEDGER_MISSING', severity: 'critical', count: verifiedPaymentsWithoutLedger, message: 'Pembayaran terverifikasi belum memiliki entri ledger.' }] : []),
      ...(voidedPaymentsWithoutReversal ? [{ code: 'PAYMENT_REVERSAL_MISSING', severity: 'critical', count: voidedPaymentsWithoutReversal, message: 'Pembayaran dibatalkan belum memiliki entri reversal ledger.' }] : []),
      ...(applicantsWithoutParent ? [{ code: 'PARENT_DATA_MISSING', severity: 'warning', count: applicantsWithoutParent, message: 'Pendaftar belum memiliki data orang tua/wali.' }] : []),
      ...(activeComponents === 0 && eligibleRegistrations > 0 ? [{ code: 'SELECTION_COMPONENTS_MISSING', severity: 'critical', count: eligibleRegistrations, message: 'Belum ada komponen seleksi aktif untuk pendaftar yang memenuhi syarat.' }] : []),
    ];

    return NextResponse.json({
      academicYear: selectedYear,
      checkedAt: new Date().toISOString(),
      totals: { registrations: totalRegistrations, waves, activeSelectionComponents: activeComponents, eligibleForSelection: eligibleRegistrations, completedScores, expectedScores, scoreCompletion },
      stages: [
        { key: 'registration', label: 'Pendaftaran', count: totalRegistrations, detail: registration },
        { key: 'verification', label: 'Verifikasi dokumen', count: pendingDocuments + revisionDocuments, detail: { pending: pendingDocuments, needsRevision: revisionDocuments } },
        { key: 'selection', label: 'Seleksi', count: eligibleRegistrations, detail: { activeComponents, completedScores, expectedScores, completionPercent: scoreCompletion, undecidedResults } },
        { key: 'announcement', label: 'Pengumuman', count: unpublishedDecisions, detail: { unpublishedDecisions } },
        { key: 'finance', label: 'Keuangan', count: Object.values(payments).reduce((sum, item) => sum + item.count, 0), detail: { assessment, payments, verifiedWithoutLedger: verifiedPaymentsWithoutLedger, voidedWithoutReversal: voidedPaymentsWithoutReversal } },
        { key: 'reregistration', label: 'Daftar ulang', count: Object.values(reRegistration).reduce((sum, value) => sum + value, 0), detail: { ...reRegistration, acceptedWithoutRecord: publishedAcceptedWithoutReregistration } },
      ],
      warnings,
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Ringkasan alur kerja belum dapat dimuat. Periksa koneksi database dan migrasi.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
