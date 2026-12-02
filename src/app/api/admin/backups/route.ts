import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Export excludes credentials, sessions, password-reset tokens, registration access tokens,
// Google Drive file identifiers, and binary file contents. This is a data snapshot, not a full DB restore image.
export async function GET() {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('USERS', 'MANAGE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || session.user.role !== 'SUPER_ADMIN') return NextResponse.json({ error: 'Backup hanya dapat diakses Super Administrator.' }, { status: 403 });
  const [academicYears, waves, applicants, parents, previousSchools, registrations, documents, requirements, selectionComponents, selectionScores, selectionResults, announcements, reRegistrations, occupationLevels, feeTariffs, specialDiscountPolicies, settlementDiscountPolicies, feeProfiles, feeAssessments, payments, sppPeriods, siteSettings] = await Promise.all([
    prisma.academicYear.findMany(), prisma.registrationWave.findMany(), prisma.applicant.findMany(), prisma.applicantParent.findMany(), prisma.previousSchool.findMany(), prisma.registration.findMany(),
    prisma.applicantDocument.findMany({ select: { id: true, registrationId: true, type: true, originalName: true, mimeType: true, sizeBytes: true, status: true, reviewerId: true, reviewNotes: true, uploadedAt: true, reviewedAt: true, archivedAt: true, archivedById: true, archiveReason: true, requirementId: true } }),
    prisma.documentRequirement.findMany(), prisma.selectionComponent.findMany(), prisma.selectionScore.findMany(), prisma.selectionResult.findMany(), prisma.announcement.findMany(), prisma.reRegistration.findMany(),
    prisma.occupationLevel.findMany(), prisma.feeTariff.findMany(), prisma.specialDiscountPolicy.findMany(), prisma.settlementDiscountPolicy.findMany(), prisma.applicantFeeProfile.findMany(), prisma.feeAssessment.findMany(),
    prisma.paymentTransaction.findMany({ select: { id: true, registrationId: true, component: true, amount: true, method: true, reference: true, notes: true, status: true, paidAt: true, verifiedAt: true, verifiedById: true, rejectionReason: true, createdAt: true, updatedAt: true } }),
    prisma.paymentSppPeriod.findMany(), prisma.siteSetting.findMany({ where: { key: { in: ['public.schoolName','public.schoolShortName','public.schoolAddress','public.schoolPhone','public.schoolEmail','public.website','public.headmasterName','public.publicNotice'] } } }),
  ]);
  const snapshot = { format: 'SPMB-SMPIT-BUSTANUL-ULUM-DATA-SNAPSHOT', version: 1, createdAt: new Date().toISOString(), createdBy: { name: session.user.name, email: session.user.email }, warning: 'Snapshot data aplikasi. Tidak memuat file biner Google Drive, kredensial, hash kata sandi, sesi, token akses, atau token reset. Pemulihan harus dilakukan melalui prosedur DBA pada database uji terlebih dahulu.', data: { academicYears, waves, applicants, parents, previousSchools, registrations, documents, requirements, selectionComponents, selectionScores, selectionResults, announcements, reRegistrations, occupationLevels, feeTariffs, specialDiscountPolicies, settlementDiscountPolicies, feeProfiles, feeAssessments, payments, sppPeriods, siteSettings } };
  await writeAuditLog({ actorId: session.user.id, action: 'DATA_BACKUP_EXPORTED', entityType: 'DataBackup', afterData: { format: snapshot.format, version: snapshot.version, registrationCount: registrations.length, documentMetadataCount: documents.length } });
  const body = JSON.stringify(snapshot, null, 2);
  return new Response(body, { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="spmb-data-backup-${new Date().toISOString().slice(0,10)}.json"`, 'Cache-Control': 'private, no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' } });
}
