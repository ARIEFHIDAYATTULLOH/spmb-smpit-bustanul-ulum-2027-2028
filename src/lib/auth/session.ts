import { cookies } from 'next/headers';
import { getDb } from '@/lib/db';
import { hashToken, randomToken } from './crypto';

export const STAFF_SESSION_COOKIE = 'spmb_staff_session';
export const STAFF_SESSION_TTL_SECONDS = 60 * 60 * 8;
export const STAFF_SESSION_IDLE_SECONDS = 60 * 30;
const SESSION_TOUCH_INTERVAL_MS = 5 * 60 * 1000;

export async function createStaffSession(input: {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const prisma = await getDb();
  const rawToken = randomToken();
  const expiresAt = new Date(Date.now() + STAFF_SESSION_TTL_SECONDS * 1000);

  await prisma.userSession.create({
    data: {
      userId: input.userId,
      tokenHash: hashToken(rawToken),
      expiresAt,
      lastSeenAt: new Date(),
      ipAddress: input.ipAddress?.slice(0, 64),
      userAgent: input.userAgent?.slice(0, 255),
    },
  });

  return { rawToken, expiresAt };
}

export async function getCurrentStaff() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(STAFF_SESSION_COOKIE)?.value;
  if (!rawToken) return null;
  const prisma = await getDb();

  const session = await prisma.userSession.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    select: {
      id: true,
      createdAt: true,
      lastSeenAt: true,
      expiresAt: true,
      revokedAt: true,
      user: { select: { id: true, name: true, email: true, role: true, isActive: true } },
    },
  });

  const now = new Date();
  if (!session || session.revokedAt || session.expiresAt <= now || !session.user.isActive) return null;

  const lastActivity = session.lastSeenAt ?? session.createdAt;
  if (now.getTime() - lastActivity.getTime() > STAFF_SESSION_IDLE_SECONDS * 1000) {
    await prisma.userSession.updateMany({ where: { id: session.id, revokedAt: null }, data: { revokedAt: now } });
    return null;
  }

  if (now.getTime() - lastActivity.getTime() >= SESSION_TOUCH_INTERVAL_MS) {
    await prisma.userSession.updateMany({
      where: { id: session.id, revokedAt: null, lastSeenAt: session.lastSeenAt },
      data: { lastSeenAt: now },
    });
  }

  return { sessionId: session.id, user: session.user };
}

export async function revokeStaffSession(rawToken: string) {
  const prisma = await getDb();
  await prisma.userSession.updateMany({
    where: { tokenHash: hashToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
