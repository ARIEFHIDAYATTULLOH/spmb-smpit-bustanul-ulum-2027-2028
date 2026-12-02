import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const dynamic = 'force-dynamic';
const schema = z.object({ title: z.string().trim().min(5).max(160), content: z.string().trim().min(10).max(5000) });
export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('RESULTS', 'APPROVE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat menerbitkan pengumuman.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Judul atau isi pengumuman tidak valid.' }, { status: 400 });
  const year = await prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true, code: true } });
  if (!year) return NextResponse.json({ error: 'Tahun pelajaran aktif tidak ditemukan.' }, { status: 409 });
  const decided = await prisma.selectionResult.count({ where: { registration: { academicYearId: year.id }, status: { in: ['ACCEPTED', 'WAITLISTED', 'NOT_ACCEPTED'] } } });
  if (!decided) return NextResponse.json({ error: 'Belum ada keputusan seleksi yang dapat diumumkan.' }, { status: 409 });
  try {
    const now = new Date();
    const announcement = await prisma.$transaction(async (tx) => {
      await tx.selectionResult.updateMany({ where: { registration: { academicYearId: year.id }, status: { in: ['ACCEPTED', 'WAITLISTED', 'NOT_ACCEPTED'] } }, data: { publishedAt: now } });
      return tx.announcement.create({ data: { academicYearId: year.id, title: parsed.data.title, content: parsed.data.content, isPublished: true, publishedAt: now } });
    });
    await writeAuditLog({ actorId: session.user.id, action: 'SELECTION_RESULTS_PUBLISHED', entityType: 'Announcement', entityId: announcement.id, afterData: { title: announcement.title, academicYear: year.code, resultCount: decided } });
    return NextResponse.json({ ok: true, announcementId: announcement.id, resultCount: decided });
  } catch { return NextResponse.json({ error: 'Pengumuman gagal diterbitkan.' }, { status: 500 }); }
}
