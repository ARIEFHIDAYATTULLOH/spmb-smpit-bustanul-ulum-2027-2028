import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { requireModulePermission } from '@/lib/auth/module-permissions';
import { writeAuditLog } from '@/lib/auth/audit';
import { hashToken } from '@/lib/auth/crypto';
import { STAFF_SESSION_COOKIE } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const access = await requireModulePermission('USERS', 'MANAGE');
  if (!access.ok) return NextResponse.json({ error: 'Akses ditolak.' }, { status: access.status });

  const sessions = await prisma.userSession.findMany({
    where: { revokedAt: null, expiresAt: { gt: new Date() }, user: { isActive: true } },
    take: 100,
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, userId: true, createdAt: true, lastSeenAt: true, expiresAt: true,
      ipAddress: true, userAgent: true,
      user: { select: { name: true, email: true, role: true } },
    },
  });
  const rawToken = request.cookies.get(STAFF_SESSION_COOKIE)?.value;
  const currentSession = rawToken ? await prisma.userSession.findUnique({ where: { tokenHash: hashToken(rawToken) }, select: { id: true } }) : null;
  return NextResponse.json({ sessions, currentSessionId: currentSession?.id ?? null }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}

const RevokeSchema = z.object({ sessionId: z.string().min(1).max(128) });
export async function DELETE(request: NextRequest) {
  const prisma = await getDb();
  const access = await requireModulePermission('USERS', 'MANAGE');
  if (!access.ok) return NextResponse.json({ error: 'Akses ditolak.' }, { status: access.status });
  const parsed = RevokeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Sesi tidak valid.' }, { status: 400 });

  const target = await prisma.userSession.findUnique({
    where: { id: parsed.data.sessionId },
    select: { id: true, userId: true, tokenHash: true, revokedAt: true, user: { select: { email: true } } },
  });
  if (!target || target.revokedAt) return NextResponse.json({ error: 'Sesi tidak ditemukan atau sudah dicabut.' }, { status: 404 });
  const currentToken = request.cookies.get(STAFF_SESSION_COOKIE)?.value;
  if (currentToken && target.tokenHash === hashToken(currentToken)) {
    return NextResponse.json({ error: 'Sesi yang sedang digunakan tidak dapat dicabut dari halaman ini. Gunakan tombol Keluar.' }, { status: 400 });
  }
  await prisma.userSession.update({ where: { id: target.id }, data: { revokedAt: new Date() } });
  await writeAuditLog({
    actorId: access.user.id,
    action: 'AUTH_SESSION_REVOKED_BY_ADMIN',
    entityType: 'UserSession',
    entityId: target.id,
    ipAddress: request.headers.get('cf-connecting-ip') ?? undefined,
    userAgent: request.headers.get('user-agent') ?? undefined,
    afterData: { targetUserId: target.userId, targetEmail: target.user.email },
  });
  return NextResponse.json({ ok: true });
}
