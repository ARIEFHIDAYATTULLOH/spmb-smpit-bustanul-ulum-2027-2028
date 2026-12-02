import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma, SelectionCategory } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { selectionCategories } from '@/lib/selection/constants';
import { writeAuditLog } from '@/lib/auth/audit';

export const dynamic = 'force-dynamic';
const updateSchema = z.object({ components: z.array(z.object({ category: z.nativeEnum(SelectionCategory), name: z.string().trim().min(2).max(100), description: z.string().trim().max(500).optional().nullable(), maxScore: z.number().positive().max(10000), weight: z.number().min(0).max(100).nullable(), isRequired: z.boolean(), isActive: z.boolean() })).length(6) });

export async function GET() {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('SELECTION', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'].includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 403 });
  const year = await prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true, code: true } });
  if (!year) return NextResponse.json({ error: 'Tahun pelajaran aktif belum tersedia.' }, { status: 409 });
  await prisma.selectionComponent.createMany({ data: selectionCategories.map((item, index) => ({ academicYearId: year.id, category: item.category, name: item.name, description: item.description, maxScore: 100, weight: null, isRequired: true, isActive: true, sortOrder: index })), skipDuplicates: true });
  const components = await prisma.selectionComponent.findMany({ where: { academicYearId: year.id }, orderBy: { sortOrder: 'asc' } });
  return NextResponse.json({ academicYear: year, components });
}

export async function PUT(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('SELECTION', 'MANAGE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat mengubah konfigurasi seleksi.' }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data konfigurasi tidak valid.', details: parsed.error.flatten() }, { status: 400 });
  if (new Set(parsed.data.components.map((item) => item.category)).size !== 6) return NextResponse.json({ error: 'Setiap kategori harus muncul tepat satu kali.' }, { status: 400 });
  const totalWeight = parsed.data.components.reduce((sum, item) => sum + (item.weight ?? 0), 0);
  if (parsed.data.components.some((item) => item.weight !== null) && Math.abs(totalWeight - 100) > 0.001) return NextResponse.json({ error: 'Jika bobot mulai diisi, total bobot keenam kategori harus tepat 100%.' }, { status: 400 });
  const year = await prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true } });
  if (!year) return NextResponse.json({ error: 'Tahun pelajaran aktif belum tersedia.' }, { status: 409 });
  try {
    await prisma.$transaction(async (tx) => {
      for (const [index, item] of parsed.data.components.entries()) await tx.selectionComponent.upsert({
        where: { academicYearId_category: { academicYearId: year.id, category: item.category } },
        create: { academicYearId: year.id, category: item.category, name: item.name, description: item.description ?? null, maxScore: new Prisma.Decimal(item.maxScore), weight: item.weight === null ? null : new Prisma.Decimal(item.weight), isRequired: item.isRequired, isActive: item.isActive, sortOrder: index },
        update: { name: item.name, description: item.description ?? null, maxScore: new Prisma.Decimal(item.maxScore), weight: item.weight === null ? null : new Prisma.Decimal(item.weight), isRequired: item.isRequired, isActive: item.isActive, sortOrder: index },
      });
    });
    await writeAuditLog({ actorId: session.user.id, action: 'SELECTION_COMPONENTS_UPDATED', entityType: 'AcademicYear', entityId: year.id, afterData: { totalWeight, components: parsed.data.components } });
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: 'Konfigurasi gagal disimpan.' }, { status: 500 }); }
}
