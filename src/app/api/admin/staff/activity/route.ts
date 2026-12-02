import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { sanitizeAuditPayload } from '@/lib/auth/audit-redaction';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('AUDIT_LOG', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN','ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Akses riwayat aktivitas hanya untuk administrator.' }, { status: 403 });
  const params = request.nextUrl.searchParams;
  const actorId = params.get('actorId') || undefined;
  const action = params.get('action') || undefined;
  const logs = await prisma.auditLog.findMany({ where: { ...(actorId ? { actorId } : {}), ...(action ? { action: { contains: action, mode: 'insensitive' } } : {}) }, take: 100, orderBy: { createdAt: 'desc' }, select: { id: true, action: true, entityType: true, entityId: true, beforeData: true, afterData: true, ipAddress: true, createdAt: true, actor: { select: { name: true, email: true } } } });
  return NextResponse.json({ logs: logs.map((log) => ({ ...log, beforeData: sanitizeAuditPayload(log.beforeData), afterData: sanitizeAuditPayload(log.afterData) })) }, { headers: { 'Cache-Control': 'private, no-store' } });
}
