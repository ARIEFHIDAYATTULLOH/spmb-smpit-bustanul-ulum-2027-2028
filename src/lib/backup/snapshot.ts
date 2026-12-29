import { getDb } from '@/lib/db';
import { getR2Bucket } from '@/lib/storage/r2';

const PUBLIC_SITE_KEYS = [
  'public.schoolName',
  'public.schoolShortName',
  'public.schoolAddress',
  'public.schoolPhone',
  'public.schoolWhatsapp',
  'public.schoolEmail',
  'public.website',
  'public.headmasterName',
  'public.schoolLogoUrl',
  'public.schoolVision',
  'public.schoolMission',
  'public.publicNotice',
];

export interface BackupSnapshotMetadata {
  key: string;
  sizeBytes: number;
  uploadedAt: string;
  category: 'auto-rollover' | 'manual';
  academicYearCode: string | null;
}

export function isValidBackupKey(key: string): boolean {
  return /^backups\/(auto-rollover|manual)\/[A-Za-z0-9._-]+\.json$/.test(key) && !key.includes('..');
}

export async function buildDataSnapshot(input: {
  createdBy: { name: string; email: string };
  academicYearId?: string;
  reason?: string;
}) {
  const prisma = await getDb();
  const yearFilter = input.academicYearId ? { id: input.academicYearId } : undefined;
  const byYear = input.academicYearId ? { academicYearId: input.academicYearId } : undefined;
  const byRegistrationYear = input.academicYearId
    ? { registration: { academicYearId: input.academicYearId } }
    : undefined;

  const [
    academicYears,
    waves,
    registrations,
    requirements,
    selectionComponents,
    announcements,
    occupationLevels,
    feeTariffs,
    specialDiscountPolicies,
    settlementDiscountPolicies,
    siteSettings,
  ] = await Promise.all([
    prisma.academicYear.findMany({ where: yearFilter }),
    prisma.registrationWave.findMany({ where: byYear }),
    prisma.registration.findMany({ where: byYear }),
    prisma.documentRequirement.findMany({ where: byYear }),
    prisma.selectionComponent.findMany({ where: byYear }),
    prisma.announcement.findMany({ where: byYear }),
    prisma.occupationLevel.findMany(),
    prisma.feeTariff.findMany(),
    prisma.specialDiscountPolicy.findMany(),
    prisma.settlementDiscountPolicy.findMany(),
    prisma.siteSetting.findMany({ where: { key: { in: PUBLIC_SITE_KEYS } } }),
  ]);

  const applicantIds = [...new Set(registrations.map((item) => item.applicantId))];
  const applicantWhere = input.academicYearId ? { id: { in: applicantIds } } : undefined;
  const parentWhere = input.academicYearId ? { applicantId: { in: applicantIds } } : undefined;

  const [
    applicants,
    parents,
    previousSchools,
    documents,
    selectionScores,
    selectionResults,
    reRegistrations,
    feeProfiles,
    feeAssessments,
    payments,
    sppPeriods,
  ] = await Promise.all([
    prisma.applicant.findMany({ where: applicantWhere }),
    prisma.applicantParent.findMany({ where: parentWhere }),
    prisma.previousSchool.findMany({ where: parentWhere }),
    prisma.applicantDocument.findMany({
      where: byRegistrationYear,
      select: {
        id: true,
        registrationId: true,
        type: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        status: true,
        reviewerId: true,
        reviewNotes: true,
        uploadedAt: true,
        reviewedAt: true,
        archivedAt: true,
        archivedById: true,
        archiveReason: true,
        requirementId: true,
      },
    }),
    prisma.selectionScore.findMany({ where: byRegistrationYear }),
    prisma.selectionResult.findMany({ where: byRegistrationYear }),
    prisma.reRegistration.findMany({ where: byRegistrationYear }),
    prisma.applicantFeeProfile.findMany({ where: byRegistrationYear }),
    prisma.feeAssessment.findMany({ where: byRegistrationYear }),
    prisma.paymentTransaction.findMany({
      where: byRegistrationYear,
      select: {
        id: true,
        registrationId: true,
        component: true,
        amount: true,
        method: true,
        reference: true,
        notes: true,
        status: true,
        paidAt: true,
        verifiedAt: true,
        verifiedById: true,
        rejectionReason: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.paymentSppPeriod.findMany({
      where: input.academicYearId
        ? { payment: { registration: { academicYearId: input.academicYearId } } }
        : undefined,
    }),
  ]);

  const scopedYearCode = input.academicYearId ? (academicYears[0]?.code ?? null) : null;

  return {
    format: 'SPMB-SMPIT-BUSTANUL-ULUM-DATA-SNAPSHOT',
    version: 2,
    scope: input.academicYearId ? 'ACADEMIC_YEAR' : 'FULL',
    academicYearCode: scopedYearCode,
    reason: input.reason ?? 'MANUAL_SNAPSHOT',
    createdAt: new Date().toISOString(),
    createdBy: { name: input.createdBy.name, email: input.createdBy.email },
    warning:
      'Snapshot data aplikasi. Tidak memuat file biner Cloudflare R2, kredensial, hash kata sandi, sesi, token akses, atau token reset. Pemulihan harus dilakukan melalui prosedur DBA pada database uji terlebih dahulu.',
    data: {
      academicYears,
      waves,
      applicants,
      parents,
      previousSchools,
      registrations,
      documents,
      requirements,
      selectionComponents,
      selectionScores,
      selectionResults,
      announcements,
      reRegistrations,
      occupationLevels,
      feeTariffs,
      specialDiscountPolicies,
      settlementDiscountPolicies,
      feeProfiles,
      feeAssessments,
      payments,
      sppPeriods,
      siteSettings,
    },
  };
}

export async function saveSnapshotToR2(input: {
  snapshot: Awaited<ReturnType<typeof buildDataSnapshot>>;
  category: 'auto-rollover' | 'manual';
  yearCode?: string | null;
}): Promise<{ key: string; sizeBytes: number; uploadedAt: string }> {
  const bucket = await getR2Bucket();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const yearSlug = input.yearCode ? input.yearCode.replace(/[^0-9A-Za-z]+/g, '-') : 'full';
  const key = `backups/${input.category}/${yearSlug}-${timestamp}.json`;

  if (!isValidBackupKey(key)) {
    throw new Error('Kunci backup tidak valid.');
  }

  const body = JSON.stringify(input.snapshot, null, 2);
  const bytes = new TextEncoder().encode(body);

  await bucket.put(key, bytes, {
    httpMetadata: { contentType: 'application/json; charset=utf-8' },
    customMetadata: {
      category: input.category,
      academicYearCode: input.yearCode ?? 'ALL',
      registrationCount: String(input.snapshot.data.registrations.length),
    },
  });

  return {
    key,
    sizeBytes: bytes.byteLength,
    uploadedAt: new Date().toISOString(),
  };
}

export async function listR2Backups(limit = 50): Promise<BackupSnapshotMetadata[]> {
  const bucket = await getR2Bucket();
  const listed = await bucket.list({ prefix: 'backups/', limit });

  return listed.objects
    .filter((item) => isValidBackupKey(item.key))
    .map((item) => {
      const category: 'auto-rollover' | 'manual' = item.key.startsWith('backups/auto-rollover/')
        ? 'auto-rollover'
        : 'manual';
      const yearMatch = item.key.match(/backups\/(?:auto-rollover|manual)\/(\d{4})-(\d{4})-/);
      return {
        key: item.key,
        sizeBytes: item.size,
        uploadedAt: item.uploaded.toISOString(),
        category,
        academicYearCode: yearMatch ? `${yearMatch[1]}/${yearMatch[2]}` : null,
      };
    })
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
}

export async function downloadR2Backup(key: string): Promise<{ bytes: Uint8Array; sizeBytes: number } | null> {
  if (!isValidBackupKey(key)) {
    throw new Error('Kunci backup tidak valid.');
  }
  const bucket = await getR2Bucket();
  const object = await bucket.get(key);
  if (!object) return null;
  const bytes = new Uint8Array(await object.arrayBuffer());
  return { bytes, sizeBytes: bytes.byteLength };
}
