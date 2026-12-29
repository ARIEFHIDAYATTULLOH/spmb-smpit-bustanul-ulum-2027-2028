import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { getDb } from '@/lib/db';
import { registrationSchema } from '@/lib/registration/schemas';
import { hashToken, randomToken } from '@/lib/auth/crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function makeRegistrationNumber(academicYearCode: string) {
  const suffix = randomBytes(4).toString('hex').toUpperCase();
  const [startYear, endYear] = academicYearCode.split('/');
  const yearTag = `${startYear?.slice(-2) ?? '00'}${endYear?.slice(-2) ?? '00'}`;
  return `SPMB${yearTag}-${Date.now().toString(36).toUpperCase()}-${suffix}`;
}

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const body = await request.json().catch(() => null);
  const parsed = registrationSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({
      error: 'Periksa kembali data pendaftaran.',
      details: parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
    }, { status: 400 });
  }

  const input = parsed.data;
  const now = new Date();
  const accessCode = randomToken(24);

  try {
    const created = await prisma.$transaction(async (tx) => {
      const academicYear = await tx.academicYear.findFirst({
        where: { isActive: true },
        select: { id: true, code: true, quotaTotal: true, registrationFeeFree: true, registrationFeeAmount: true },
      });

      if (!academicYear) throw new Error('REGISTRATION_NOT_OPEN');
      const registrationNumber = makeRegistrationNumber(academicYear.code);

      const wave = await tx.registrationWave.findFirst({
        where: {
          id: input.waveId,
          academicYearId: academicYear.id,
          status: 'OPEN',
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
            { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
          ],
        },
        select: { id: true, quota: true, name: true },
      });

      if (!wave) throw new Error('WAVE_NOT_OPEN');
      if (!academicYear.registrationFeeFree || Number(academicYear.registrationFeeAmount) !== 0) {
        throw new Error('FEE_CONFIGURATION_INVALID');
      }

      const activeStatuses = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_REVISION', 'VERIFIED', 'IN_SELECTION', 'ACCEPTED', 'WAITLISTED', 'RE_REGISTERED'] as const;

      if (academicYear.quotaTotal !== null) {
        const totalCount = await tx.registration.count({
          where: { academicYearId: academicYear.id, status: { in: [...activeStatuses] } },
        });
        if (totalCount >= academicYear.quotaTotal) throw new Error('TOTAL_QUOTA_FULL');
      }

      if (wave.quota !== null) {
        const waveCount = await tx.registration.count({
          where: { waveId: wave.id, status: { in: [...activeStatuses] } },
        });
        if (waveCount >= wave.quota) throw new Error('WAVE_QUOTA_FULL');
      }

      if (input.applicant.nik) {
        const duplicate = await tx.applicant.findUnique({ where: { nik: input.applicant.nik }, select: { id: true } });
        if (duplicate) throw new Error('DUPLICATE_NIK');
      }
      if (input.applicant.nisn) {
        const duplicate = await tx.applicant.findUnique({ where: { nisn: input.applicant.nisn }, select: { id: true } });
        if (duplicate) throw new Error('DUPLICATE_NISN');
      }

      const applicant = await tx.applicant.create({
        data: {
          fullName: input.applicant.fullName,
          nickname: input.applicant.nickname || null,
          nik: input.applicant.nik || null,
          nisn: input.applicant.nisn || null,
          gender: input.applicant.gender,
          birthPlace: input.applicant.birthPlace,
          birthDate: new Date(`${input.applicant.birthDate}T00:00:00.000Z`),
          religion: input.applicant.religion || null,
          address: input.applicant.address,
          village: input.applicant.village,
          district: input.applicant.district,
          regency: input.applicant.regency,
          province: input.applicant.province,
          postalCode: input.applicant.postalCode || null,
          phone: input.applicant.phone || null,
          email: input.applicant.email || null,
          parents: {
            create: input.parents.map((parent) => ({
              type: parent.type,
              fullName: parent.fullName,
              nik: parent.nik || null,
              occupation: parent.occupation || null,
              education: parent.education || null,
              phone: parent.phone || null,
              email: parent.email || null,
              address: parent.address || null,
            })),
          },
          previousSchool: {
            create: {
              name: input.previousSchool.name,
              npsn: input.previousSchool.npsn || null,
              address: input.previousSchool.address || null,
              graduationYear: input.previousSchool.graduationYear,
              examNumber: input.previousSchool.examNumber || null,
            },
          },
        },
        select: { id: true },
      });

      const registration = await tx.registration.create({
        data: {
          registrationNumber,
          academicYearId: academicYear.id,
          waveId: wave.id,
          applicantId: applicant.id,
          status: 'SUBMITTED',
        },
        select: { id: true, registrationNumber: true, submittedAt: true },
      });

      await tx.registrationAccessToken.create({
        data: {
          registrationId: registration.id,
          tokenHash: hashToken(accessCode),
          expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 180),
        },
      });

      return { registration, waveName: wave.name };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 15000 });

    return NextResponse.json({
      ok: true,
      registrationNumber: created.registration.registrationNumber,
      submittedAt: created.registration.submittedAt.toISOString(),
      waveName: created.waveName,
      accessCode,
      message: 'Pendaftaran berhasil dikirim. Simpan nomor pendaftaran dan kode akses ini.',
    }, { status: 201, headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    const errors: Record<string, { status: number; message: string }> = {
      REGISTRATION_NOT_OPEN: { status: 403, message: 'Pendaftaran belum dibuka.' },
      WAVE_NOT_OPEN: { status: 403, message: 'Gelombang yang dipilih tidak sedang dibuka.' },
      FEE_CONFIGURATION_INVALID: { status: 409, message: 'Konfigurasi biaya pendaftaran belum sesuai. Hubungi panitia.' },
      TOTAL_QUOTA_FULL: { status: 409, message: 'Kuota penerimaan telah terpenuhi.' },
      WAVE_QUOTA_FULL: { status: 409, message: 'Kuota gelombang ini telah terpenuhi.' },
      DUPLICATE_NIK: { status: 409, message: 'NIK calon murid sudah terdaftar. Hubungi panitia jika ini merupakan kesalahan.' },
      DUPLICATE_NISN: { status: 409, message: 'NISN calon murid sudah terdaftar. Hubungi panitia jika ini merupakan kesalahan.' },
    };

    if (message in errors) {
      const item = errors[message];
      return NextResponse.json({ error: item.message }, { status: item.status });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'Data calon murid sudah pernah terdaftar. Periksa NIK/NISN atau hubungi panitia.' }, { status: 409 });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      return NextResponse.json({ error: 'Pendaftaran sedang diproses bersamaan. Silakan kirim kembali.' }, { status: 409 });
    }

    return NextResponse.json({ error: 'Pendaftaran belum dapat diproses. Silakan coba kembali.' }, { status: 500 });
  }
}
