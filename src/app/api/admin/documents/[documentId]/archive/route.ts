import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const dynamic = 'force-dynamic';
const schema = z.object({ archived: z.boolean(), reason: z.string().trim().max(500).optional().default('') });
export async function PATCH(request: NextRequest, context: { params: Promise<{ documentId: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('VERIFICATION', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat mengarsipkan dokumen.' }, { status: 403 });
  const { documentId } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data arsip tidak valid.' }, { status: 400 });
  if (parsed.data.archived && parsed.data.reason.length < 5) return NextResponse.json({ error: 'Alasan pengarsipan minimal 5 karakter.' }, { status: 422 });
  const current = await prisma.applicantDocument.findUnique({ where: { id: documentId }, select: { id: true, archivedAt: true, archiveReason: true } });
  if (!current) return NextResponse.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
  const updated = await prisma.applicantDocument.update({ where: { id: documentId }, data: parsed.data.archived
    ? { archivedAt: new Date(), archivedById: session.user.id, archiveReason: parsed.data.reason }
    : { archivedAt: null, archivedById: null, archiveReason: null }, select: { id: true, archivedAt: true, archiveReason: true } });
  await writeAuditLog({ actorId: session.user.id, action: parsed.data.archived ? 'DOCUMENT_ARCHIVED' : 'DOCUMENT_UNARCHIVED', entityType: 'ApplicantDocument', entityId: documentId, beforeData: { archivedAt: current.archivedAt, archiveReason: current.archiveReason }, afterData: { archivedAt: updated.archivedAt, archiveReason: updated.archiveReason } });
  return NextResponse.json({ ok: true, document: updated });
}
