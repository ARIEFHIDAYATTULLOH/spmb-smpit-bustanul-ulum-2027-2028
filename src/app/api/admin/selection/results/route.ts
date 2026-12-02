import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma, SelectionResultStatus } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const dynamic = 'force-dynamic';
const schema = z.object({ registrationId: z.string().min(1), status: z.enum(['ACCEPTED', 'WAITLISTED', 'NOT_ACCEPTED']), decisionNotes: z.string().trim().max(1000).optional().default('') });

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('RESULTS', 'APPROVE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat menetapkan hasil seleksi.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data keputusan tidak valid.' }, { status: 400 });
  const { registrationId, status, decisionNotes } = parsed.data;
  const registration = await prisma.registration.findUnique({ where: { id: registrationId }, include: { academicYear: { select: { id: true, code: true, isActive: true } }, selectionScores: { include: { component: true } }, applicant: { select: { fullName: true } } } });
  if (!registration) return NextResponse.json({ error: 'Pendaftar tidak ditemukan.' }, { status: 404 });
  if (!['VERIFIED', 'IN_SELECTION', 'ACCEPTED', 'WAITLISTED', 'REJECTED'].includes(registration.status)) return NextResponse.json({ error: 'Pendaftar belum memenuhi tahap seleksi.' }, { status: 409 });
  const active = await prisma.selectionComponent.findMany({ where: { academicYearId: registration.academicYearId, isActive: true }, orderBy: { sortOrder: 'asc' } });
  if (!active.length) return NextResponse.json({ error: 'Komponen seleksi aktif belum dikonfigurasi.' }, { status: 409 });
  const scoreByComponent = new Map(registration.selectionScores.map((item) => [item.componentId, item]));
  const missing = active.filter((component) => component.isRequired && scoreByComponent.get(component.id)?.score === null || component.isRequired && !scoreByComponent.has(component.id));
  if (missing.length) return NextResponse.json({ error: `Penilaian belum lengkap: ${missing.map((item) => item.name).join(', ')}.` }, { status: 409 });
  const hasWeights = active.some((item) => item.weight !== null);
  let finalScore: Prisma.Decimal | null = null;
  if (hasWeights) {
    if (active.some((item) => item.weight === null)) return NextResponse.json({ error: 'Bobot seluruh komponen aktif harus diisi sebelum nilai akhir dihitung.' }, { status: 409 });
    const weightTotal = active.reduce((sum, item) => sum + Number(item.weight), 0);
    if (Math.abs(weightTotal - 100) > 0.001) return NextResponse.json({ error: 'Total bobot komponen aktif harus tepat 100%.' }, { status: 409 });
    const weighted = active.reduce((sum, component) => {
      const score = scoreByComponent.get(component.id)?.score;
      if (score === null || score === undefined) return sum;
      return sum + (Number(score) / Number(component.maxScore)) * Number(component.weight);
    }, 0);
    finalScore = new Prisma.Decimal(weighted.toFixed(2));
  }
  const resultStatus = status as SelectionResultStatus;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.selectionResult.upsert({
        where: { registrationId },
        create: { registrationId, status: resultStatus, finalScore, decisionNotes, decidedAt: new Date() },
        update: { status: resultStatus, finalScore, decisionNotes, decidedAt: new Date(), publishedAt: null },
      });
      const registrationStatus = status === 'ACCEPTED' ? 'ACCEPTED' : status === 'WAITLISTED' ? 'WAITLISTED' : 'REJECTED';
      await tx.registration.update({ where: { id: registrationId }, data: { status: registrationStatus } });
    });
    await writeAuditLog({ actorId: session.user.id, action: 'SELECTION_RESULT_DECIDED', entityType: 'Registration', entityId: registrationId, afterData: { registrationNumber: registration.registrationNumber, applicant: registration.applicant.fullName, status, finalScore: finalScore?.toString() ?? null, decisionNotes } });
    return NextResponse.json({ ok: true, finalScore: finalScore?.toString() ?? null });
  } catch { return NextResponse.json({ error: 'Keputusan gagal disimpan.' }, { status: 500 }); }
}
