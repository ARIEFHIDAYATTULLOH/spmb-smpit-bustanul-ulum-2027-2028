import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
import {
  buildDataSnapshot,
  downloadR2Backup,
  isValidBackupKey,
  listR2Backups,
  saveSnapshotToR2,
} from '@/lib/backup/snapshot';
import { z } from 'zod';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CreateBackupSchema = z
  .object({
    academicYearId: z.string().min(1).max(64).optional(),
  })
  .optional();

// Export excludes credentials, sessions, password-reset tokens, registration access tokens,
// storage secrets, and binary file contents. This is a data snapshot, not a full DB restore image.
export async function GET(request: NextRequest) {
  const permissionDenied = await authorizeApiModule('USERS', 'MANAGE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Backup hanya dapat diakses Super Administrator.' }, { status: 403 });
  }

  const mode = request.nextUrl.searchParams.get('mode');
  const downloadKey = request.nextUrl.searchParams.get('downloadKey');
  const previewKey = request.nextUrl.searchParams.get('previewKey');

  if (mode === 'list') {
    try {
      const backups = await listR2Backups(50);
      return NextResponse.json(
        { backups, storageAvailable: true },
        { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
      );
    } catch {
      return NextResponse.json(
        {
          backups: [],
          storageAvailable: false,
          note: 'Binding Cloudflare R2 SPMB_STORAGE belum aktif pada lingkungan ini.',
        },
        { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
      );
    }
  }

  if (previewKey) {
    if (!isValidBackupKey(previewKey)) {
      return NextResponse.json({ error: 'Kunci arsip backup tidak valid.' }, { status: 400 });
    }
    try {
      const result = await downloadR2Backup(previewKey);
      if (!result) {
        return NextResponse.json({ error: 'File backup tidak ditemukan di Cloudflare R2.' }, { status: 404 });
      }
      const parsed = JSON.parse(new TextDecoder().decode(result.bytes)) as {
        format?: string;
        version?: number;
        createdAt?: string;
        exportedAt?: string;
        reason?: string;
        scope?: string;
        academicYearCode?: string | null;
        createdBy?: { name?: string; email?: string };
        data?: {
          academicYears?: unknown[];
          waves?: unknown[];
          registrations?: Array<{ status?: string }>;
          documents?: unknown[];
          selectionResults?: Array<{ status?: string }>;
          reRegistrations?: unknown[];
          payments?: Array<{ status?: string; amount?: number | string }>;
          paymentTransactions?: Array<{ status?: string; amount?: number | string }>;
          announcements?: unknown[];
        };
      };
      const registrations = parsed.data?.registrations ?? [];
      const payments = parsed.data?.payments ?? parsed.data?.paymentTransactions ?? [];
      const statusCounts: Record<string, number> = {};
      for (const reg of registrations) {
        const key = reg.status ?? 'UNKNOWN';
        statusCounts[key] = (statusCounts[key] ?? 0) + 1;
      }
      const verifiedRevenue = payments
        .filter((p) => p.status === 'VERIFIED')
        .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

      await writeAuditLog({
        actorId: session.user.id,
        action: 'DATA_BACKUP_PREVIEWED',
        entityType: 'DataBackup',
        afterData: { key: previewKey, sizeBytes: result.sizeBytes },
      });

      return NextResponse.json(
        {
          key: previewKey,
          sizeBytes: result.sizeBytes,
          format: parsed.format ?? 'spmb-data-snapshot',
          version: parsed.version ?? 1,
          exportedAt: parsed.createdAt ?? parsed.exportedAt ?? null,
          reason: parsed.reason ?? null,
          scope: parsed.scope ?? null,
          academicYearCode: parsed.academicYearCode ?? null,
          createdBy: parsed.createdBy?.name ?? null,
          counts: {
            academicYears: parsed.data?.academicYears?.length ?? 0,
            waves: parsed.data?.waves?.length ?? 0,
            registrations: registrations.length,
            documents: parsed.data?.documents?.length ?? 0,
            selectionResults: parsed.data?.selectionResults?.length ?? 0,
            reRegistrations: parsed.data?.reRegistrations?.length ?? 0,
            paymentTransactions: payments.length,
            announcements: parsed.data?.announcements?.length ?? 0,
          },
          registrationStatuses: statusCounts,
          verifiedRevenue,
        },
        { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
      );
    } catch {
      return NextResponse.json({ error: 'Gagal membaca pratinjau arsip backup dari Cloudflare R2.' }, { status: 503 });
    }
  }

  if (downloadKey) {
    if (!isValidBackupKey(downloadKey)) {
      return NextResponse.json({ error: 'Kunci arsip backup tidak valid.' }, { status: 400 });
    }
    try {
      const result = await downloadR2Backup(downloadKey);
      if (!result) {
        return NextResponse.json({ error: 'File backup tidak ditemukan di Cloudflare R2.' }, { status: 404 });
      }
      const fileName = downloadKey.split('/').pop() || 'spmb-backup.json';
      await writeAuditLog({
        actorId: session.user.id,
        action: 'DATA_BACKUP_DOWNLOADED_FROM_R2',
        entityType: 'DataBackup',
        afterData: { key: downloadKey, sizeBytes: result.sizeBytes },
      });
      return new Response(new Uint8Array(result.bytes), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${fileName}"`,
          'Content-Length': String(result.sizeBytes),
          'Cache-Control': 'private, no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch {
      return NextResponse.json({ error: 'Gagal mengunduh arsip backup dari Cloudflare R2.' }, { status: 503 });
    }
  }

  const academicYearId = request.nextUrl.searchParams.get('academicYearId') || undefined;
  const snapshot = await buildDataSnapshot({
    createdBy: { name: session.user.name, email: session.user.email },
    academicYearId,
    reason: 'MANUAL_DOWNLOAD',
  });
  await writeAuditLog({
    actorId: session.user.id,
    action: 'DATA_BACKUP_EXPORTED',
    entityType: 'DataBackup',
    afterData: {
      format: snapshot.format,
      version: snapshot.version,
      scope: snapshot.scope,
      academicYearCode: snapshot.academicYearCode,
      registrationCount: snapshot.data.registrations.length,
      documentMetadataCount: snapshot.data.documents.length,
    },
  });
  const body = JSON.stringify(snapshot, null, 2);
  const yearSuffix = snapshot.academicYearCode ? `-${snapshot.academicYearCode.replace(/[^0-9A-Za-z]+/g, '-')}` : '';
  return new Response(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="spmb-data-backup${yearSuffix}-${new Date().toISOString().slice(0, 10)}.json"`,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function POST(request: NextRequest) {
  const permissionDenied = await authorizeApiModule('USERS', 'MANAGE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || session.user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Backup hanya dapat diakses Super Administrator.' }, { status: 403 });
  }

  const parsed = CreateBackupSchema.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Parameter backup tidak valid.' }, { status: 400 });
  }

  const snapshot = await buildDataSnapshot({
    createdBy: { name: session.user.name, email: session.user.email },
    academicYearId: parsed.data?.academicYearId,
    reason: 'MANUAL_ARCHIVE_R2',
  });

  try {
    const saved = await saveSnapshotToR2({
      snapshot,
      category: 'manual',
      yearCode: snapshot.academicYearCode,
    });
    await writeAuditLog({
      actorId: session.user.id,
      action: 'DATA_BACKUP_ARCHIVED_TO_R2',
      entityType: 'DataBackup',
      afterData: {
        key: saved.key,
        sizeBytes: saved.sizeBytes,
        scope: snapshot.scope,
        academicYearCode: snapshot.academicYearCode,
        registrationCount: snapshot.data.registrations.length,
      },
    });
    return NextResponse.json(
      { ok: true, backup: saved },
      { status: 201, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  } catch {
    return NextResponse.json(
      { error: 'Gagal menyimpan snapshot ke Cloudflare R2. Pastikan binding SPMB_STORAGE aktif.' },
      { status: 503 },
    );
  }
}
