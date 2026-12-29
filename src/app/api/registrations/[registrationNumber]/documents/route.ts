
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { DocumentType } from '@prisma/client';
import { getDb } from '@/lib/db';
import { hashToken } from '@/lib/auth/crypto';
import { isAllowedMimeType } from '@/lib/storage/file-validation';
import {
  getStorageProvider,
  getConfiguredStorageProviderName,
} from '@/lib/storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const fallbackRules: Record<string, {
  label: string;
  maxSizeBytes: number;
  mime: string[];
}> = {
  FAMILY_CARD: {
    label: 'Kartu Keluarga',
    maxSizeBytes: 5 * 1024 * 1024,
    mime: ['image/jpeg', 'image/png', 'application/pdf'],
  },
  BIRTH_CERTIFICATE: {
    label: 'Akta Kelahiran',
    maxSizeBytes: 5 * 1024 * 1024,
    mime: ['image/jpeg', 'image/png', 'application/pdf'],
  },
  PHOTO: {
    label: 'Pas Foto',
    maxSizeBytes: 5 * 1024 * 1024,
    mime: ['image/jpeg', 'image/png'],
  },
  GRADUATION_CERTIFICATE: {
    label: 'Ijazah / Surat Keterangan',
    maxSizeBytes: 5 * 1024 * 1024,
    mime: ['image/jpeg', 'image/png', 'application/pdf'],
  },
  SCHOOL_REPORT: {
    label: 'Rapor',
    maxSizeBytes: 5 * 1024 * 1024,
    mime: ['image/jpeg', 'image/png', 'application/pdf'],
  },
  OTHER: {
    label: 'Dokumen lainnya',
    maxSizeBytes: 5 * 1024 * 1024,
    mime: ['image/jpeg', 'image/png', 'application/pdf'],
  },
};

const extensions: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ registrationNumber: string }> },
) {
  const prisma = await getDb();
  const { registrationNumber } = await context.params;
  const accessCode = request.headers.get('x-registration-token');

  if (!accessCode) {
    return NextResponse.json(
      { error: 'Kode akses diperlukan.' },
      { status: 401 },
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get('file');
  const type = formData?.get('type');

  if (
    !(file instanceof File) ||
    typeof type !== 'string' ||
    !Object.hasOwn(fallbackRules, type)
  ) {
    return NextResponse.json(
      { error: 'File atau jenis dokumen tidak valid.' },
      { status: 400 },
    );
  }

  const documentType = type as keyof typeof fallbackRules;

  if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
    return NextResponse.json(
      { error: 'Ukuran file maksimal 5 MB.' },
      { status: 413 },
    );
  }

  const registration = await prisma.registration.findUnique({
    where: { registrationNumber },
    select: {
      id: true,
      academicYearId: true,
      status: true,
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
      { error: 'Kode akses tidak valid atau sudah kedaluwarsa.' },
      { status: 403 },
    );
  }

  if (['ACCEPTED', 'REJECTED', 'WITHDRAWN', 'RE_REGISTERED'].includes(registration.status)) {
    return NextResponse.json(
      { error: 'Status pendaftaran sudah final sehingga dokumen tidak dapat diubah lagi.' },
      { status: 409 },
    );
  }

  const requirement = await prisma.documentRequirement.findUnique({
    where: {
      academicYearId_type: {
        academicYearId: registration.academicYearId,
        type: documentType as DocumentType,
      },
    },
    select: {
      id: true,
      label: true,
      maxSizeBytes: true,
      allowedMimeTypes: true,
      isActive: true,
    },
  });

  const fallback = fallbackRules[documentType];

  if (requirement && !requirement.isActive) {
    return NextResponse.json(
      { error: 'Jenis dokumen ini tidak sedang diminta.' },
      { status: 400 },
    );
  }

  const maxSize = requirement?.maxSizeBytes ?? fallback.maxSizeBytes;
  const allowedMimeTypes = requirement?.allowedMimeTypes ?? fallback.mime;

  if (file.size > maxSize) {
    return NextResponse.json(
      {
        error: `Ukuran file maksimal ${Math.floor(maxSize / 1024 / 1024)} MB.`,
      },
      { status: 413 },
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedMime = isAllowedMimeType(buffer, allowedMimeTypes);

  if (!detectedMime) {
    return NextResponse.json(
      { error: 'Isi file tidak sesuai dengan format yang diizinkan.' },
      { status: 415 },
    );
  }

  const logicalKey =
    `registrations/${registration.id}/${randomUUID()}.${extensions[detectedMime]}`;

  let uploadedProvider: ReturnType<typeof getStorageProvider> | null = null;
  let uploadedKey: string | null = null;

  try {
    const providerName = getConfiguredStorageProviderName();
    const provider = getStorageProvider(providerName);

    const storageKey = await provider.upload({
      key: logicalKey,
      body: new Uint8Array(buffer),
      contentType: detectedMime,
      metadata: {
        registration: registration.id,
        documentType,
      },
    });

    uploadedProvider = provider;
    uploadedKey = storageKey;

    const document = await prisma.$transaction(async (tx) => {
      const created = await tx.applicantDocument.create({
        data: {
          registrationId: registration.id,
          type: documentType as DocumentType,
          originalName: file.name.slice(0, 180),
          storageKey,
          storageProvider: providerName,
          mimeType: detectedMime,
          sizeBytes: buffer.length,
          requirementId: requirement?.id ?? null,
        },
        select: {
          id: true,
          type: true,
          originalName: true,
          sizeBytes: true,
          uploadedAt: true,
        },
      });

      await tx.registration.updateMany({
        where: {
          id: registration.id,
          status: { in: ['SUBMITTED', 'NEEDS_REVISION', 'VERIFIED'] },
        },
        data: {
          status: 'UNDER_REVIEW',
          verifiedAt: null,
        },
      });

      return created;
    });

    return NextResponse.json(
      { ok: true, document },
      { status: 201 },
    );
  } catch {
    if (uploadedProvider && uploadedKey) {
      try {
        await uploadedProvider.delete(uploadedKey);
      } catch {
        console.error('BUILD43.4: cleanup dokumen storage gagal.');
      }
    }

    return NextResponse.json(
      {
        error: 'Dokumen belum berhasil disimpan. Silakan coba kembali.',
      },
      { status: 503 },
    );
  }
}
