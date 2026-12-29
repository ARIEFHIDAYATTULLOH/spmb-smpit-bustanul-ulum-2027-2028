import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { hashRateLimitKey, verifyPassword } from '@/lib/auth/crypto';
import { createStaffSession, STAFF_SESSION_COOKIE, STAFF_SESSION_TTL_SECONDS } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DUMMY_PASSWORD_HASH = `pbkdf2$sha256$100000$${'0'.repeat(32)}$${'0'.repeat(64)}`;

const LoginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

function getClientIp(request: NextRequest) {
  // Trust only the first proxy-provided value when deployed behind the managed platform.
  return request.headers.get('cf-connecting-ip')
    ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    ?? 'unknown';
}

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const parsed = LoginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Email atau kata sandi tidak valid.' }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const ip = getClientIp(request);
  const identifierHash = hashRateLimitKey(email);
  const ipHash = hashRateLimitKey(ip);
  const windowStart = new Date(Date.now() - 15 * 60 * 1000);
  const rateLimitFilters = ip !== 'unknown'
    ? [{ identifierHash }, { ipHash }]
    : [{ identifierHash }];

  const recentFailures = await prisma.loginAttempt.count({
    where: {
      succeeded: false,
      attemptedAt: { gte: windowStart },
      OR: rateLimitFilters,
    },
  });

  if (recentFailures >= 8) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan login. Silakan coba kembali 15 menit lagi.' },
      { status: 429 },
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });
  const passwordOk = await verifyPassword(
    parsed.data.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );
  const succeeded = Boolean(user && user.isActive && passwordOk);

  await prisma.loginAttempt.create({
    data: { identifierHash, ipHash, succeeded },
  });

  if (!succeeded || !user) {
    return NextResponse.json({ error: 'Email atau kata sandi tidak benar.' }, { status: 401 });
  }

  const session = await createStaffSession({
    userId: user.id,
    ipAddress: ip,
    userAgent: request.headers.get('user-agent') ?? undefined,
  });

  await writeAuditLog({
    actorId: user.id,
    action: 'AUTH_LOGIN_SUCCESS',
    entityType: 'UserSession',
    ipAddress: ip,
    userAgent: request.headers.get('user-agent') ?? undefined,
    afterData: { role: user.role },
  });

  const response = NextResponse.json({
    ok: true,
    redirectTo: '/admin/dashboard',
    user: { name: user.name, role: user.role },
  });

  response.cookies.set(STAFF_SESSION_COOKIE, session.rawToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    expires: session.expiresAt,
    maxAge: STAFF_SESSION_TTL_SECONDS,
  });

  return response;
}
