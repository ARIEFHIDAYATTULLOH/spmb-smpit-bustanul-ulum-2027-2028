import { NextRequest, NextResponse } from 'next/server';
import { DocumentStatus } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { hashToken } from '@/lib/auth/crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({
  registrationNumber: z.string().trim().min(5).max(40),
  accessCode: z.string().trim().min(12).max(128),
});

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Nomor pendaftaran atau kode akses tidak valid.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const { registrationNumber, accessCode } = parsed.data;
  const prisma = await getDb();

  const registration = await prisma.registration.findUnique({
    where: { registrationNumber },
    select: {
      id: true,
      academicYearId: true,
      registrationNumber: true,
      status: true,
      submittedAt: true,
      verifiedAt: true,
      academicYear: {
        select: {
          code: true,
          documentRequirements: {
            where: { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { type: 'asc' }],
            select: {
              type: true,
              label: true,
              description: true,
              isRequired: true,
              maxSizeBytes: true,
              allowedMimeTypes: true,
            },
          },
        },
      },
      wave: { select: { name: true } },
      applicant: { select: { fullName: true } },
      documents: {
        where: { archivedAt: null },
        orderBy: { uploadedAt: 'desc' },
        select: {
          type: true,
          status: true,
          reviewNotes: true,
          requirement: { select: { label: true } },
        },
      },
      selectionResult: {
        select: { status: true, publishedAt: true },
      },
      reRegistration: {
        select: { status: true },
      },
      accessTokens: {
        where: {
          tokenHash: hashToken(accessCode),
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!registration || registration.accessTokens.length === 0) {
    return NextResponse.json(
      { error: 'Nomor pendaftaran tidak ditemukan atau kode akses tidak valid.' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const latestByType = new Map<string, (typeof registration.documents)[number]>();
  for (const doc of registration.documents) {
    if (!latestByType.has(doc.type)) {
      latestByType.set(doc.type, doc);
    }
  }
  const activeDocuments = [...latestByType.values()];

  const documentSummary = {
    total: activeDocuments.length,
    approved: activeDocuments.filter((d) => d.status === DocumentStatus.APPROVED).length,
    pending: activeDocuments.filter((d) => d.status === DocumentStatus.PENDING).length,
    needsRevision: activeDocuments.filter((d) => d.status === DocumentStatus.NEEDS_REVISION).length,
    rejected: activeDocuments.filter((d) => d.status === DocumentStatus.REJECTED).length,
  };

  const selectionPublished = Boolean(registration.selectionResult?.publishedAt);
  const canUploadDocuments = !['ACCEPTED', 'REJECTED', 'WITHDRAWN', 'RE_REGISTERED'].includes(registration.status);

  return NextResponse.json(
    {
      ok: true,
      registrationNumber: registration.registrationNumber,
      applicantName: registration.applicant.fullName,
      academicYear: registration.academicYear.code,
      waveName: registration.wave.name,
      status: registration.status,
      submittedAt: registration.submittedAt?.toISOString() ?? null,
      verifiedAt: registration.verifiedAt?.toISOString() ?? null,
      canUploadDocuments,
      requirements: registration.academicYear.documentRequirements,
      documentSummary,
      documents: activeDocuments.map((doc) => ({
        type: doc.type,
        label: doc.requirement?.label ?? doc.type,
        status: doc.status,
        reviewNotes: doc.reviewNotes ?? null,
      })),
      selectionPublished,
      selectionStatus: selectionPublished ? registration.selectionResult?.status ?? null : null,
      reRegistrationStatus: registration.reRegistration?.status ?? null,
    },
    { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
  );
}
