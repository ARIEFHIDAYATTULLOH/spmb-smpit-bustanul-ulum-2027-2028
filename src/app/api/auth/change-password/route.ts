import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { hashPassword, verifyPassword } from '@/lib/auth/crypto';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12, 'Kata sandi baru minimal 12 karakter.').max(200),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentStaff();
  if (!session) {
    return NextResponse.json(
      { error: 'Sesi login tidak valid. Silakan masuk kembali.' },
      { status: 401, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const parsed = ChangePasswordSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Data perubahan kata sandi tidak valid.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const { currentPassword, newPassword } = parsed.data;
  if (currentPassword === newPassword) {
    return NextResponse.json(
      { error: 'Kata sandi baru harus berbeda dengan kata sandi saat ini.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const prisma = await getDb();
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, passwordHash: true, isActive: true },
  });

  if (!user || !user.isActive) {
    return NextResponse.json(
      { error: 'Akun tidak aktif.' },
      { status: 403, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { error: 'Kata sandi saat ini tidak sesuai.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const nextHash = await hashPassword(newPassword);
  const now = new Date();

  const revokedCount = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { passwordHash: nextHash },
    });
    const revoked = await tx.userSession.updateMany({
      where: {
        userId: user.id,
        id: { not: session.sessionId },
        revokedAt: null,
      },
      data: { revokedAt: now },
    });
    return revoked.count;
  });

  await writeAuditLog({
    actorId: session.user.id,
    action: 'STAFF_PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user.id,
    afterData: { selfService: true, otherSessionsRevoked: revokedCount },
  });

  return NextResponse.json(
    {
      ok: true,
      otherSessionsRevoked: revokedCount,
      message: 'Kata sandi berhasil diperbarui. Sesi login di perangkat lain telah dicabut.',
    },
    { headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
  );
}
