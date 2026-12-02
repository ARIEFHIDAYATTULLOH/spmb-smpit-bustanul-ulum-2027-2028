import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { FeeDiscountValueType, Prisma } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
import { DEFAULT_FINANCE_UNIT, OCCUPATION_LEVELS } from '@/lib/finance/constants';

export const dynamic = 'force-dynamic';
const money = z.number().finite().min(0).max(1_000_000_000_000);
const tariffSchema = z.object({ occupationLevelCode: z.string().min(1), sppMonthly: money, buildingFee: money, pangkalFee: money, isConfigured: z.boolean() });
const discountSchema = z.object({ code: z.string().trim().min(2).max(30).regex(/^[A-Z0-9_-]+$/), name: z.string().trim().min(2).max(100), priority: z.number().int().positive().max(999), sppValueType: z.nativeEnum(FeeDiscountValueType), sppValue: money, buildingValueType: z.nativeEnum(FeeDiscountValueType), buildingValue: money, requiresEvidence: z.boolean(), description: z.string().trim().max(500).nullable().optional(), isActive: z.boolean() });
const updateSchema = z.object({ tariffs: z.array(tariffSchema).length(22), discounts: z.array(discountSchema).max(50), settlement: z.object({ valueType: z.nativeEnum(FeeDiscountValueType), sppValue: money, buildingValue: money, isActive: z.boolean() }) });

export async function GET() {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses ke pengaturan keuangan.' }, { status: 403 });
  const year = await prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true, code: true, name: true } });
  if (!year) return NextResponse.json({ error: 'Tahun pelajaran aktif belum tersedia.' }, { status: 409 });
  await prisma.occupationLevel.createMany({ data: OCCUPATION_LEVELS.map((item) => ({ ...item })), skipDuplicates: true });
  const levels = await prisma.occupationLevel.findMany({ orderBy: { sortOrder: 'asc' } });
  await prisma.feeTariff.createMany({ data: levels.map((level) => ({ academicYearId: year.id, occupationLevelId: level.id, unitCode: DEFAULT_FINANCE_UNIT, sppMonthly: 0, buildingFee: 0, pangkalFee: 0, isConfigured: false })), skipDuplicates: true });
  await prisma.settlementDiscountPolicy.upsert({ where: { academicYearId: year.id }, create: { academicYearId: year.id, valueType: 'PERCENTAGE', sppValue: 0, buildingValue: 0, isActive: false }, update: {} });
  const [tariffs, discounts, settlement] = await Promise.all([
    prisma.feeTariff.findMany({ where: { academicYearId: year.id, unitCode: DEFAULT_FINANCE_UNIT }, include: { occupationLevel: true }, orderBy: { occupationLevel: { sortOrder: 'asc' } } }),
    prisma.specialDiscountPolicy.findMany({ where: { academicYearId: year.id }, orderBy: { priority: 'asc' } }),
    prisma.settlementDiscountPolicy.findUnique({ where: { academicYearId: year.id } }),
  ]);
  return NextResponse.json({ academicYear: year, unitCode: DEFAULT_FINANCE_UNIT, levels, tariffs, discounts, settlement });
}

export async function PUT(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'MANAGE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat mengubah pengaturan keuangan.' }, { status: 403 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data pengaturan keuangan tidak valid.', details: parsed.error.flatten() }, { status: 400 });
  const { tariffs, discounts, settlement } = parsed.data;
  if (new Set(tariffs.map((item) => item.occupationLevelCode)).size !== 22) return NextResponse.json({ error: 'Setiap level pekerjaan harus memiliki tepat satu tarif.' }, { status: 400 });
  if (new Set(discounts.map((item) => item.code)).size !== discounts.length || new Set(discounts.map((item) => item.priority)).size !== discounts.length) return NextResponse.json({ error: 'Kode dan prioritas potongan tidak boleh duplikat.' }, { status: 400 });
  if (discounts.some((item) => item.sppValueType === 'PERCENTAGE' && item.sppValue > 100 || item.buildingValueType === 'PERCENTAGE' && item.buildingValue > 100)) return NextResponse.json({ error: 'Persentase potongan khusus maksimal 100%.' }, { status: 400 });
  if (settlement.valueType === 'PERCENTAGE' && (settlement.sppValue > 100 || settlement.buildingValue > 100)) return NextResponse.json({ error: 'Persentase diskon pelunasan maksimal 100%.' }, { status: 400 });
  const year = await prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true, code: true } });
  if (!year) return NextResponse.json({ error: 'Tahun pelajaran aktif belum tersedia.' }, { status: 409 });
  const levels = await prisma.occupationLevel.findMany({ select: { id: true, code: true } });
  const levelMap = new Map(levels.map((item) => [item.code, item.id]));
  if (tariffs.some((item) => !levelMap.has(item.occupationLevelCode))) return NextResponse.json({ error: 'Terdapat level pekerjaan yang tidak dikenal.' }, { status: 400 });
  try {
    await prisma.$transaction(async (tx) => {
      for (const item of tariffs) {
        const occupationLevelId = levelMap.get(item.occupationLevelCode)!;
        await tx.feeTariff.upsert({
          where: { academicYearId_occupationLevelId_unitCode: { academicYearId: year.id, occupationLevelId, unitCode: DEFAULT_FINANCE_UNIT } },
          create: { academicYearId: year.id, occupationLevelId, unitCode: DEFAULT_FINANCE_UNIT, sppMonthly: new Prisma.Decimal(item.sppMonthly), buildingFee: new Prisma.Decimal(item.buildingFee), pangkalFee: new Prisma.Decimal(item.pangkalFee), isConfigured: item.isConfigured },
          update: { sppMonthly: new Prisma.Decimal(item.sppMonthly), buildingFee: new Prisma.Decimal(item.buildingFee), pangkalFee: new Prisma.Decimal(item.pangkalFee), isConfigured: item.isConfigured },
        });
      }
      if (discounts.length > 0) await tx.specialDiscountPolicy.updateMany({
        where: { academicYearId: year.id },
        data: { priority: { increment: 10000 } },
      });
      for (const item of discounts) await tx.specialDiscountPolicy.upsert({
        where: { academicYearId_code: { academicYearId: year.id, code: item.code } },
        create: { academicYearId: year.id, ...item, sppValue: new Prisma.Decimal(item.sppValue), buildingValue: new Prisma.Decimal(item.buildingValue), description: item.description ?? null },
        update: { ...item, sppValue: new Prisma.Decimal(item.sppValue), buildingValue: new Prisma.Decimal(item.buildingValue), description: item.description ?? null },
      });
      await tx.settlementDiscountPolicy.upsert({
        where: { academicYearId: year.id },
        create: { academicYearId: year.id, valueType: settlement.valueType, sppValue: new Prisma.Decimal(settlement.sppValue), buildingValue: new Prisma.Decimal(settlement.buildingValue), isActive: settlement.isActive },
        update: { valueType: settlement.valueType, sppValue: new Prisma.Decimal(settlement.sppValue), buildingValue: new Prisma.Decimal(settlement.buildingValue), isActive: settlement.isActive },
      });
    });
    await writeAuditLog({ actorId: session.user.id, action: 'FINANCE_CONFIGURATION_UPDATED', entityType: 'AcademicYear', entityId: year.id, afterData: { unitCode: DEFAULT_FINANCE_UNIT, tariffsConfigured: tariffs.filter((item) => item.isConfigured).length, discountCodes: discounts.map((item) => item.code), settlement } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return NextResponse.json({ error: 'Konfigurasi bertabrakan dengan data unik yang sudah ada. Periksa prioritas potongan.' }, { status: 409 });
    return NextResponse.json({ error: 'Pengaturan keuangan gagal disimpan.' }, { status: 500 });
  }
}
