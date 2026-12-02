import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { getCurrentStaff } from '@/lib/auth/session';
import { sanitizeAuditPayload } from '@/lib/auth/audit-redaction';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function parseDate(value: string | null, endOfDay = false): Date | undefined {
  if (!value) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const calendarDate = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(calendarDate.getTime()) || calendarDate.toISOString().slice(0, 10) !== value) return undefined;
  return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}+07:00`);
}

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('AUDIT_LOG', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN', 'ADMIN'].includes(session.user.role)) {
    return NextResponse.json({ error: 'Akses audit hanya untuk administrator.' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  const params = request.nextUrl.searchParams;
  const page = Math.max(1, Math.min(10000, Number(params.get('page') || 1) || 1));
  const pageSize = Math.max(10, Math.min(100, Number(params.get('pageSize') || 25) || 25));
  const fromValue = params.get('from');
  const toValue = params.get('to');
  const from = parseDate(fromValue);
  const to = parseDate(toValue, true);
  if ((fromValue && !from) || (toValue && !to) || (from && to && from > to)) {
    return NextResponse.json({ error: 'Rentang tanggal tidak valid. Gunakan YYYY-MM-DD dan tanggal awal tidak boleh melewati tanggal akhir.' }, { status: 400, headers: { 'Cache-Control': 'no-store' } });
  }
  const actorId = (params.get('actorId') || '').trim().slice(0, 64);
  const action = (params.get('action') || '').trim().slice(0, 80);
  const entityType = (params.get('entityType') || '').trim().slice(0, 80);
  const where = {
    ...(actorId ? { actorId } : {}),
    ...(action ? { action: { contains: action, mode: 'insensitive' as const } } : {}),
    ...(entityType ? { entityType: { contains: entityType, mode: 'insensitive' as const } } : {}),
    ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true, action: true, entityType: true, entityId: true,
        beforeData: true, afterData: true, ipAddress: true, userAgent: true, createdAt: true,
        actor: { select: { id: true, name: true, role: true } },
      },
    }),
  ]);

  return NextResponse.json({
    page, pageSize, total, pageCount: Math.ceil(total / pageSize),
    logs: rows.map((row) => ({ ...row, beforeData: sanitizeAuditPayload(row.beforeData), afterData: sanitizeAuditPayload(row.afterData) })),
    note: 'Data audit bersifat baca-saja. Nilai identitas langsung dan kredensial disamarkan.',
  }, { headers: { 'Cache-Control': 'private, no-store' } });
}
