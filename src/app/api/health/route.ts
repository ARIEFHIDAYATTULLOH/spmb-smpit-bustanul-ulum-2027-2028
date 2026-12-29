import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const checkedAt = new Date().toISOString();

  try {
    const prisma = await getDb();
    await prisma.$queryRaw`SELECT 1`;
    const activeYear = await prisma.academicYear.findFirst({
      where: { isActive: true },
      select: { code: true },
    });

    return NextResponse.json(
      {
        status: 'ok',
        app: 'spmb-smpit-bustanul-ulum',
        release: 'BUILD-45',
        academicYear: activeYear?.code ?? null,
        database: 'connected',
        checkedAt,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        app: 'spmb-smpit-bustanul-ulum',
        release: 'BUILD-45',
        academicYear: null,
        database: 'unavailable',
        checkedAt,
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
