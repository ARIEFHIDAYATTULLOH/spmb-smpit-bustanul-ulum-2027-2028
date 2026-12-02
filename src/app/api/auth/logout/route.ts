import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { hashToken } from '@/lib/auth/crypto';
import { revokeStaffSession, STAFF_SESSION_COOKIE } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const rawToken = request.cookies.get(STAFF_SESSION_COOKIE)?.value;
  if (rawToken) {
    const session = await prisma.userSession.findUnique({
      where: { tokenHash: hashToken(rawToken) },
      select: { id: true, userId: true },
    });

    await revokeStaffSession(rawToken);

    if (session) {
      await writeAuditLog({
        actorId: session.userId,
        action: 'AUTH_LOGOUT',
        entityType: 'UserSession',
        entityId: session.id,
        ipAddress: request.headers.get('cf-connecting-ip') ?? undefined,
        userAgent: request.headers.get('user-agent') ?? undefined,
      });
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(STAFF_SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    expires: new Date(0),
    maxAge: 0,
  });
  return response;
}
