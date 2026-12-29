import { authorizeApiModule, requireModulePermission } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getDb } from '@/lib/db';
import {
  getStorageProvider,
  getConfiguredStorageProviderName,
} from '@/lib/storage';
import { isAllowedMimeType } from '@/lib/storage/file-validation';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BYTES = 5 * 1024 * 1024;
const allowed = ['application/pdf', 'image/jpeg', 'image/png'];

const extensions: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ paymentId: string }> },
) {
  const prisma = await getDb();
  const access = await requireModulePermission('FINANCE', 'EDIT');
  if (!access.ok) {
    return NextResponse.json(
      { error: access.status === 401 ? 'Sesi login tidak valid atau telah berakhir.' : 'Anda tidak memiliki izin untuk tindakan ini.' },
      { status: access.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const user = access.user;
  const { paymentId } = await context.params;

  const payment = await prisma.paymentTransaction.findUnique({
    where: { id: paymentId },
  });

  if (!payment) {
    return NextResponse.json(
      { error: 'Transaksi tidak ditemukan.' },
      { status: 404 },
    );
  }

  if (payment.status !== 'PENDING_VERIFICATION') {
    return NextResponse.json(
      {
        error: 'Bukti hanya dapat ditambahkan pada pembayaran yang menunggu verifikasi.',
      },
      { status: 409 },
    );
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Pilih file bukti pembayaran.' },
      { status: 400 },
    );
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: 'Ukuran file maksimal 5 MB.' },
      { status: 400 },
    );
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const detectedMime = isAllowedMimeType(bytes, allowed);

  if (!detectedMime) {
    return NextResponse.json(
      { error: 'Isi file tidak sesuai dengan format PDF/JPG/PNG.' },
      { status: 400 },
    );
  }

  const safeName =
    file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) ||
    'bukti-pembayaran';

  const logicalKey =
    `payment-proofs/${payment.registrationId}/${payment.id}/${randomUUID()}.${extensions[detectedMime]}`;

  const previousKey = payment.proofStorageKey;
  const previousProviderName = payment.proofStorageProvider;

  let uploadedProvider: ReturnType<typeof getStorageProvider> | null = null;
  let uploadedKey: string | null = null;
  let updateConfirmed = false;
  let updateStateUnknown = false;

  try {
    const providerName = getConfiguredStorageProviderName();
    const provider = getStorageProvider(providerName);

    const storageKey = await provider.upload({
      key: logicalKey,
      body: new Uint8Array(bytes),
      contentType: detectedMime,
      metadata: {
        paymentId: payment.id,
      },
    });

    uploadedProvider = provider;
    uploadedKey = storageKey;

    const update = await prisma.paymentTransaction.updateMany({
      where: {
        id: payment.id,
        status: 'PENDING_VERIFICATION',
        proofStorageKey: previousKey,
      },
      data: {
        proofStorageKey: storageKey,
        proofStorageProvider: providerName,
        proofOriginalName: safeName,
        proofMimeType: detectedMime,
        proofSizeBytes: bytes.byteLength,
        proofUploadedAt: new Date(),
      },
    });

    if (update.count !== 1) {
      try {
        await provider.delete(storageKey);
        uploadedKey = null;
      } catch {
        console.error('BUILD43.4.5: cleanup bukti baru gagal.');
      }

      return NextResponse.json(
        {
          error: 'Data pembayaran berubah. Muat ulang dan coba kembali.',
        },
        { status: 409 },
      );
    }

    updateConfirmed = true;
  } catch {
    if (uploadedProvider && uploadedKey) {
      try {
        const current = await prisma.paymentTransaction.findUnique({
          where: { id: payment.id },
          select: {
            proofStorageKey: true,
            proofStorageProvider: true,
          },
        });

        updateConfirmed =
          current?.proofStorageKey === uploadedKey &&
          current?.proofStorageProvider ===
            getConfiguredStorageProviderName();
      } catch {
        updateStateUnknown = true;
        console.error(
          'BUILD43.4.5: status penyimpanan bukti perlu diperiksa.',
        );
      }

      if (!updateConfirmed && !updateStateUnknown) {
        try {
          await uploadedProvider.delete(uploadedKey);
          uploadedKey = null;
        } catch {
          console.error('BUILD43.4.5: cleanup bukti baru gagal.');
        }
      }
    }

    if (updateStateUnknown) {
      return NextResponse.json(
        {
          error: 'Status penyimpanan belum dapat dipastikan. Periksa transaksi sebelum mencoba kembali.',
        },
        { status: 503 },
      );
    }

    if (!updateConfirmed) {
      return NextResponse.json(
        {
          error: 'Bukti gagal disimpan. Silakan periksa kembali.',
        },
        { status: 503 },
      );
    }
  }

  try {
    await writeAuditLog({
      actorId: user.id,
      action: 'PAYMENT_PROOF_UPLOADED',
      entityType: 'PaymentTransaction',
      entityId: payment.id,
      afterData: {
        fileName: safeName,
        mimeType: detectedMime,
        size: bytes.byteLength,
        storageProvider: getConfiguredStorageProviderName(),
      },
    });
  } catch {
    console.error('BUILD43.4.5: audit log bukti pembayaran gagal.');
  }

  if (previousKey && previousKey !== uploadedKey) {
    try {
      const previousProvider = getStorageProvider(previousProviderName);
      await previousProvider.delete(previousKey);
    } catch {
      console.error('BUILD43.4.5: cleanup bukti pembayaran lama gagal.');
    }
  }

  return NextResponse.json({
    ok: true,
    fileName: safeName,
  });
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ paymentId: string }> },
) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'VIEW');
  if (permissionDenied) return permissionDenied;

  const { paymentId } = await context.params;

  const payment = await prisma.paymentTransaction.findUnique({
    where: { id: paymentId },
    select: {
      proofStorageKey: true,
      proofStorageProvider: true,
      proofOriginalName: true,
      proofMimeType: true,
    },
  });

  if (!payment?.proofStorageKey || !payment.proofMimeType) {
    return NextResponse.json(
      { error: 'Bukti pembayaran belum tersedia.' },
      { status: 404 },
    );
  }

  try {
    const provider = getStorageProvider(payment.proofStorageProvider);
    const result = await provider.download(payment.proofStorageKey);

    if (!result) {
      return NextResponse.json(
        { error: 'File tidak tersedia.' },
        { status: 404 },
      );
    }

    const bytes = result.body;
    const responseBody = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(responseBody).set(bytes);

    const name = (payment.proofOriginalName || 'bukti-pembayaran')
      .replace(/[\r\n"\\]/g, '_');

    return new Response(responseBody, {
      headers: {
        'Content-Type': payment.proofMimeType,
        'Content-Length': String(bytes.byteLength),
        'Content-Disposition': `inline; filename="${name}"`,
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Bukti gagal diambil dari penyimpanan.' },
      { status: 503 },
    );
  }
}
