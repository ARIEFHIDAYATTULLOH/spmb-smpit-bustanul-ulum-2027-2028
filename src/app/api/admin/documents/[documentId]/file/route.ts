import { requireModulePermission } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getStorageProvider } from '@/lib/storage';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ documentId: string }> },
) {
  const prisma = await getDb();
  const access = await requireModulePermission('VERIFICATION', 'VIEW');

  if (!access.ok) {
    return NextResponse.json(
      { error: access.status === 401 ? 'Sesi login tidak valid atau telah berakhir.' : 'Anda tidak memiliki izin untuk tindakan ini.' },
      { status: access.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const staff = access.user;

  const { documentId } = await context.params;

  const document = await prisma.applicantDocument.findUnique({
    where: { id: documentId },
    select: {
      id: true,
      storageKey: true,
      storageProvider: true,
      mimeType: true,
      originalName: true,
      registration: {
        select: {
          registrationNumber: true,
        },
      },
    },
  });

  if (!document) {
    return NextResponse.json(
      { error: 'Dokumen tidak ditemukan.' },
      { status: 404 },
    );
  }

  try {
    const provider = getStorageProvider(document.storageProvider);

    const result = await provider.download(document.storageKey);

    if (!result) {
      return NextResponse.json(
        { error: 'File tidak tersedia.' },
        { status: 404 },
      );
    }

    const bytes = result.body;
    const responseBody = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(responseBody).set(bytes);

    const safeName = document.originalName
      .replace(/[\r\n"\\]/g, '_')
      .slice(0, 150);

    await writeAuditLog({
      actorId: staff.id,
      action: 'DOCUMENT_FILE_ACCESSED',
      entityType: 'ApplicantDocument',
      entityId: document.id,
      afterData: {
        registrationNumber: document.registration.registrationNumber,
      },
    });

    return new Response(responseBody, {
      headers: {
        'Content-Type': document.mimeType,
        'Content-Length': String(bytes.byteLength),
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'File gagal diambil dari penyimpanan.' },
      { status: 503 },
    );
  }
}
