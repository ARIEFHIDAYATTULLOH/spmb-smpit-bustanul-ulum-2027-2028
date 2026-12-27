import { requireModulePermission } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { DocumentStatus, RegistrationStatus } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { writeAuditLog } from '@/lib/auth/audit';

export const dynamic = 'force-dynamic';
const schema = z.object({
  status: z.enum(['APPROVED', 'NEEDS_REVISION', 'REJECTED']),
  notes: z.string().trim().max(1000).optional().default(''),
}).superRefine((value, ctx) => {
  if ((value.status === 'NEEDS_REVISION' || value.status === 'REJECTED') && value.notes.length < 5) {
    ctx.addIssue({ code: 'custom', path: ['notes'], message: 'Catatan minimal 5 karakter untuk revisi atau penolakan.' });
  }
});

export async function PATCH(request: NextRequest, context: { params: Promise<{ registrationNumber: string; documentId: string }> }) {
  const prisma = await getDb();
  const access = await requireModulePermission('VERIFICATION', 'APPROVE');
  if (!access.ok) {
    return NextResponse.json(
      { error: access.status === 401 ? 'Sesi login tidak valid atau telah berakhir.' : 'Anda tidak memiliki izin untuk tindakan ini.' },
      { status: access.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const staff = access.user;
  const { registrationNumber, documentId } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Data tidak valid.' }, { status: 400 });

  const document = await prisma.applicantDocument.findFirst({ where: { id: documentId, registration: { registrationNumber } }, select: { id: true, registrationId: true, status: true, type: true } });
  if (!document) return NextResponse.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.applicantDocument.update({ where: { id: documentId }, data: {
      status: parsed.data.status as DocumentStatus, reviewNotes: parsed.data.notes || null,
      reviewerId: staff.id, reviewedAt: new Date(),
    }, select: { id: true, type: true, status: true, reviewNotes: true, reviewedAt: true } });
    await tx.verificationLog.create({ data: {
      registrationId: document.registrationId, actorId: staff.id,
      action: `DOCUMENT_${parsed.data.status}`, notes: `${document.type}: ${parsed.data.notes || 'Tidak ada catatan.'}`,
    } });
    const requirements = await tx.documentRequirement.findMany({ where: { academicYear: { registrations: { some: { id: document.registrationId } } }, isActive: true, isRequired: true }, select: { type: true } });
    if (requirements.length > 0) {
      const latestByType = await tx.applicantDocument.findMany({ where: { registrationId: document.registrationId }, orderBy: { uploadedAt: 'desc' }, select: { type: true, status: true } });
      const latestStatus = new Map<string, DocumentStatus>();
      for (const entry of latestByType) if (!latestStatus.has(entry.type)) latestStatus.set(entry.type, entry.status);
      const allRequiredApproved = requirements.every((requirement) => latestStatus.get(requirement.type) === DocumentStatus.APPROVED);
      if (allRequiredApproved) {
        await tx.registration.updateMany({ where: { id: document.registrationId, status: { in: [RegistrationStatus.SUBMITTED, RegistrationStatus.UNDER_REVIEW, RegistrationStatus.NEEDS_REVISION] } }, data: { status: RegistrationStatus.VERIFIED, verifiedAt: new Date() } });
      } else {
        await tx.registration.updateMany({ where: { id: document.registrationId, status: RegistrationStatus.SUBMITTED }, data: { status: RegistrationStatus.UNDER_REVIEW } });
        if (parsed.data.status === 'NEEDS_REVISION') await tx.registration.updateMany({ where: { id: document.registrationId, status: { in: [RegistrationStatus.SUBMITTED, RegistrationStatus.UNDER_REVIEW, RegistrationStatus.VERIFIED] } }, data: { status: RegistrationStatus.NEEDS_REVISION, verifiedAt: null } });
      }
    }
    return result;
  });
  await writeAuditLog({ actorId: staff.id, action: `DOCUMENT_${parsed.data.status}`, entityType: 'ApplicantDocument', entityId: documentId, afterData: { status: updated.status, notes: updated.reviewNotes, registrationNumber } });
  return NextResponse.json({ ok: true, document: updated });
}
