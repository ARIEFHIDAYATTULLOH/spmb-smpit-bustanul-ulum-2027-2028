import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const prisma = await getDb();
  const checkedAt = new Date().toISOString();

  try {
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json({
      status: 'ok',
      app: 'spmb-smpit-bustanul-ulum',
      release: 'BUILD-01-R2',
      academicYear: '2027/2028',
      database: 'connected',
      checkedAt,
    });
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        app: 'spmb-smpit-bustanul-ulum',
        release: 'BUILD-01-R2',
        academicYear: '2027/2028',
        database: 'unavailable',
        checkedAt,
      },
      { status: 503 },
    );
  }
}
