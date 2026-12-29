import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const prisma = await getDb();
    const academicYear = await prisma.academicYear.findFirst({
      where: { isActive: true },
      select: {
        id: true,
        code: true,
        name: true,
        registrationFeeFree: true,
        registrationFeeAmount: true,
        quotaTotal: true,
        waves: {
          where: { status: 'OPEN' },
          orderBy: { sortOrder: 'asc' },
          select: { id: true, code: true, name: true, description: true, startsAt: true, endsAt: true, quota: true },
        },
        documentRequirements: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          select: { type: true, label: true, description: true, isRequired: true, maxSizeBytes: true, allowedMimeTypes: true },
        },
      },
    });

    if (!academicYear) {
      return NextResponse.json({ available: false, message: 'Pendaftaran belum dibuka oleh sekolah.' });
    }

    const now = new Date();
    const waves = academicYear.waves.filter((wave) =>
      (!wave.startsAt || wave.startsAt <= now) && (!wave.endsAt || wave.endsAt >= now)
    );

    return NextResponse.json({
      available: waves.length > 0,
      academicYear: {
        id: academicYear.id,
        code: academicYear.code,
        name: academicYear.name,
        registrationFeeFree: academicYear.registrationFeeFree,
        registrationFeeAmount: academicYear.registrationFeeAmount.toString(),
        quotaTotal: academicYear.quotaTotal,
      },
      waves,
      documentRequirements: academicYear.documentRequirements,
      message: waves.length ? undefined : 'Belum ada gelombang pendaftaran yang sedang dibuka.',
    });
  } catch {
    return NextResponse.json({ available: false, message: 'Informasi pendaftaran belum dapat dimuat.' }, { status: 503 });
  }
}
