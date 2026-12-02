import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const dynamic = 'force-dynamic';
const schema = z.object({ registrationId: z.string().min(1), componentId: z.string().min(1), score: z.number().min(0), notes: z.string().trim().max(1000).optional().default('') });
export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('SELECTION', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'].includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data nilai tidak valid.' }, { status: 400 });
  const { registrationId, componentId, score, notes } = parsed.data;
  const [registration, component] = await Promise.all([
    prisma.registration.findUnique({ where: { id: registrationId }, select: { id: true, status: true, academicYearId: true, registrationNumber: true } }),
    prisma.selectionComponent.findUnique({ where: { id: componentId }, select: { id: true, academicYearId: true, maxScore: true, isActive: true } }),
  ]);
  if (!registration || !component || registration.academicYearId !== component.academicYearId || !component.isActive) return NextResponse.json({ error: 'Pendaftar atau komponen seleksi tidak ditemukan/aktif.' }, { status: 404 });
  if (!['VERIFIED', 'IN_SELECTION'].includes(registration.status)) return NextResponse.json({ error: 'Calon siswa harus menyelesaikan verifikasi dokumen sebelum dinilai.' }, { status: 409 });
  if (score > Number(component.maxScore)) return NextResponse.json({ error: `Nilai maksimal untuk komponen ini adalah ${component.maxScore.toString()}.` }, { status: 400 });
  try {
    await prisma.$transaction(async (tx) => {
      await tx.selectionScore.upsert({ where: { registrationId_componentId: { registrationId, componentId } }, create: { registrationId, componentId, evaluatorId: session.user.id, score: new Prisma.Decimal(score), notes, evaluatedAt: new Date() }, update: { evaluatorId: session.user.id, score: new Prisma.Decimal(score), notes, evaluatedAt: new Date() } });
      if (registration.status === 'VERIFIED') await tx.registration.update({ where: { id: registrationId }, data: { status: 'IN_SELECTION' } });
      await tx.verificationLog.create({ data: { registrationId, actorId: session.user.id, action: 'SELECTION_SCORE_SAVED', notes: `Nilai seleksi diperbarui. Komponen: ${componentId}; nilai: ${score}.` } });
    });
    await writeAuditLog({ actorId: session.user.id, action: 'SELECTION_SCORE_SAVED', entityType: 'Registration', entityId: registrationId, afterData: { registrationNumber: registration.registrationNumber, componentId, score, notes } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: 'Nilai gagal disimpan.' }, { status: 500 }); }
}
