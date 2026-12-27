import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const checkedAt = new Date().toISOString();

  try {
    const prisma = await getDb();
    await prisma.$queryRaw`SELECT 1`;

    return NextResponse.json(
      {
        status: 'ok',
        app: 'spmb-smpit-bustanul-ulum',
        release: 'BUILD-44',
        academicYear: '2027/2028',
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
        release: 'BUILD-44',
        academicYear: '2027/2028',
        database: 'unavailable',
        checkedAt,
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
