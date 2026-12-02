import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { FeeDiscountValueType, Prisma } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
import { DEFAULT_FINANCE_UNIT } from '@/lib/finance/constants';

export const dynamic = 'force-dynamic';
const schema = z.object({ registrationNumber: z.string().trim().min(5).max(60), occupationLevelCode: z.string().min(1), parentOccupation: z.string().trim().max(150).optional().nullable(), eligibleSpecialDiscountCodes: z.array(z.string().trim().max(30)).max(50).default([]), notes: z.string().trim().max(1000).optional().nullable() });
const roundMoney = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
function discount(base: number, type: FeeDiscountValueType, value: number) {
  return Math.min(base, roundMoney(type === 'PERCENTAGE' ? base * value / 100 : value));
}

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses untuk menetapkan level biaya.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data penetapan biaya tidak valid.', details: parsed.error.flatten() }, { status: 400 });
  const year = await prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true, code: true } });
  if (!year) return NextResponse.json({ error: 'Tahun pelajaran aktif belum tersedia.' }, { status: 409 });
  const registration = await prisma.registration.findUnique({ where: { registrationNumber: parsed.data.registrationNumber }, include: { applicant: { select: { fullName: true } } } });
  if (!registration || registration.academicYearId !== year.id) return NextResponse.json({ error: 'Pendaftar tidak ditemukan pada tahun pelajaran aktif.' }, { status: 404 });
  if (!['VERIFIED', 'IN_SELECTION', 'ACCEPTED', 'WAITLISTED'].includes(registration.status)) return NextResponse.json({ error: 'Penetapan tarif hanya tersedia untuk calon siswa yang sudah terverifikasi.' }, { status: 409 });
  const [level, tariff] = await Promise.all([
    prisma.occupationLevel.findUnique({ where: { code: parsed.data.occupationLevelCode } }),
    prisma.feeTariff.findFirst({ where: { academicYearId: year.id, unitCode: DEFAULT_FINANCE_UNIT, occupationLevel: { is: { code: parsed.data.occupationLevelCode } }, isConfigured: true }, include: { occupationLevel: true } }),
  ]);
  if (!level || !tariff) return NextResponse.json({ error: 'Tarif untuk level pekerjaan ini belum dikonfigurasi.' }, { status: 409 });
  const existingAssessment = await prisma.feeAssessment.findUnique({ where: { registrationId: registration.id }, select: { status: true } });
  if (existingAssessment?.status === 'ISSUED') return NextResponse.json({ error: 'Penilaian biaya yang sudah diterbitkan tidak dapat ditimpa. Buat prosedur revisi resmi terlebih dahulu.' }, { status: 409 });
  const eligiblePolicies = parsed.data.eligibleSpecialDiscountCodes.length ? await prisma.specialDiscountPolicy.findMany({ where: { academicYearId: year.id, code: { in: parsed.data.eligibleSpecialDiscountCodes }, isActive: true }, orderBy: { priority: 'asc' } }) : [];
  if (eligiblePolicies.length !== new Set(parsed.data.eligibleSpecialDiscountCodes).size) return NextResponse.json({ error: 'Satu atau lebih jenis potongan tidak ditemukan atau tidak aktif.' }, { status: 400 });
  const special = eligiblePolicies[0] ?? null;
  const sppMonthly = Number(tariff.sppMonthly);
  const sppGross = roundMoney(sppMonthly * 12);
  const buildingGross = Number(tariff.buildingFee);
  const pangkalGross = Number(tariff.pangkalFee);
  const specialSpp = special ? discount(sppGross, special.sppValueType, Number(special.sppValue)) : 0;
  const specialBuilding = special ? discount(buildingGross, special.buildingValueType, Number(special.buildingValue)) : 0;
  const sppAfterSpecial = roundMoney(sppGross - specialSpp);
  const buildingAfterSpecial = roundMoney(buildingGross - specialBuilding);
  const settlement = await prisma.settlementDiscountPolicy.findUnique({ where: { academicYearId: year.id } });
  const settlementSpp = settlement?.isActive ? discount(sppAfterSpecial, settlement.valueType, Number(settlement.sppValue)) : 0;
  const settlementBuilding = settlement?.isActive ? discount(buildingAfterSpecial, settlement.valueType, Number(settlement.buildingValue)) : 0;
  const amountDueAfterSpecial = roundMoney(sppAfterSpecial + buildingAfterSpecial + pangkalGross);
  const amountDueIfSettled = roundMoney(amountDueAfterSpecial - settlementSpp - settlementBuilding);
  try {
    const result = await prisma.$transaction(async (tx) => {
      const profile = await tx.applicantFeeProfile.upsert({
        where: { registrationId: registration.id },
        create: { registrationId: registration.id, occupationLevelId: level.id, parentOccupation: parsed.data.parentOccupation ?? null, specialDiscountPolicyId: special?.id ?? null, assignedById: session.user.id, notes: parsed.data.notes ?? null },
        update: { occupationLevelId: level.id, parentOccupation: parsed.data.parentOccupation ?? null, specialDiscountPolicyId: special?.id ?? null, assignedById: session.user.id, assignedAt: new Date(), notes: parsed.data.notes ?? null },
      });
      const assessment = await tx.feeAssessment.upsert({
        where: { registrationId: registration.id },
        create: { registrationId: registration.id, academicYearCode: year.code, unitCode: DEFAULT_FINANCE_UNIT, occupationLevelCode: level.code, occupationLevelName: level.name, parentOccupationSnapshot: parsed.data.parentOccupation ?? null, sppMonthly: new Prisma.Decimal(sppMonthly), sppMonths: 12, sppGross: new Prisma.Decimal(sppGross), buildingGross: new Prisma.Decimal(buildingGross), pangkalGross: new Prisma.Decimal(pangkalGross), specialDiscountCode: special?.code ?? null, specialDiscountName: special?.name ?? null, specialDiscountPriority: special?.priority ?? null, specialDiscountSppValueType: special?.sppValueType ?? null, specialDiscountSppValue: special ? new Prisma.Decimal(special.sppValue) : null, specialDiscountBuildingValueType: special?.buildingValueType ?? null, specialDiscountBuildingValue: special ? new Prisma.Decimal(special.buildingValue) : null, specialDiscountSpp: new Prisma.Decimal(specialSpp), specialDiscountBuilding: new Prisma.Decimal(specialBuilding), sppAfterSpecial: new Prisma.Decimal(sppAfterSpecial), buildingAfterSpecial: new Prisma.Decimal(buildingAfterSpecial), settlementDiscountType: settlement?.isActive ? settlement.valueType : null, settlementDiscountSppValue: settlement?.isActive ? new Prisma.Decimal(settlement.sppValue) : new Prisma.Decimal(0), settlementDiscountBuildingValue: settlement?.isActive ? new Prisma.Decimal(settlement.buildingValue) : new Prisma.Decimal(0), settlementDiscountSpp: new Prisma.Decimal(settlementSpp), settlementDiscountBuilding: new Prisma.Decimal(settlementBuilding), amountDueAfterSpecial: new Prisma.Decimal(amountDueAfterSpecial), amountDueIfSettled: new Prisma.Decimal(amountDueIfSettled) },
        update: { status: 'DRAFT', academicYearCode: year.code, unitCode: DEFAULT_FINANCE_UNIT, occupationLevelCode: level.code, occupationLevelName: level.name, parentOccupationSnapshot: parsed.data.parentOccupation ?? null, sppMonthly: new Prisma.Decimal(sppMonthly), sppMonths: 12, sppGross: new Prisma.Decimal(sppGross), buildingGross: new Prisma.Decimal(buildingGross), pangkalGross: new Prisma.Decimal(pangkalGross), specialDiscountCode: special?.code ?? null, specialDiscountName: special?.name ?? null, specialDiscountPriority: special?.priority ?? null, specialDiscountSppValueType: special?.sppValueType ?? null, specialDiscountSppValue: special ? new Prisma.Decimal(special.sppValue) : null, specialDiscountBuildingValueType: special?.buildingValueType ?? null, specialDiscountBuildingValue: special ? new Prisma.Decimal(special.buildingValue) : null, specialDiscountSpp: new Prisma.Decimal(specialSpp), specialDiscountBuilding: new Prisma.Decimal(specialBuilding), sppAfterSpecial: new Prisma.Decimal(sppAfterSpecial), buildingAfterSpecial: new Prisma.Decimal(buildingAfterSpecial), settlementDiscountType: settlement?.isActive ? settlement.valueType : null, settlementDiscountSppValue: settlement?.isActive ? new Prisma.Decimal(settlement.sppValue) : new Prisma.Decimal(0), settlementDiscountBuildingValue: settlement?.isActive ? new Prisma.Decimal(settlement.buildingValue) : new Prisma.Decimal(0), settlementDiscountSpp: new Prisma.Decimal(settlementSpp), settlementDiscountBuilding: new Prisma.Decimal(settlementBuilding), amountDueAfterSpecial: new Prisma.Decimal(amountDueAfterSpecial), amountDueIfSettled: new Prisma.Decimal(amountDueIfSettled) },
      });
      return { profile, assessment };
    });
    await writeAuditLog({ actorId: session.user.id, action: 'APPLICANT_FEE_PROFILE_ASSIGNED', entityType: 'Registration', entityId: registration.id, afterData: { registrationNumber: registration.registrationNumber, occupationLevelCode: level.code, eligibleSpecialDiscountCodes: parsed.data.eligibleSpecialDiscountCodes, selectedSpecialDiscountCode: special?.code ?? null, amountDueAfterSpecial, amountDueIfSettled } });
    return NextResponse.json({ ok: true, applicantName: registration.applicant.fullName, profileId: result.profile.id, assessment: { id: result.assessment.id, sppGross, buildingGross, pangkalGross, specialDiscountSpp: specialSpp, specialDiscountBuilding: specialBuilding, sppAfterSpecial, buildingAfterSpecial, settlementDiscountSpp: settlementSpp, settlementDiscountBuilding: settlementBuilding, amountDueAfterSpecial, amountDueIfSettled, settlementDiscountRequiresFullPayment: true, selectedSpecialDiscountCode: special?.code ?? null, selectedSpecialDiscountName: special?.name ?? null } });
  } catch {
    return NextResponse.json({ error: 'Penetapan tarif calon siswa gagal disimpan.' }, { status: 500 });
  }
}
