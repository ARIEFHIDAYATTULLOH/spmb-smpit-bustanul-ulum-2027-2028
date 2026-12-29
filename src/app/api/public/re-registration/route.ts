import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { hashToken } from '@/lib/auth/crypto';

export const dynamic = 'force-dynamic';
const schema = z.object({ registrationNumber: z.string().trim().min(5).max(40), accessCode: z.string().trim().min(12).max(128), action: z.enum(['VIEW', 'CONFIRM']) });

export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data tidak valid.' }, { status: 400 });
  const { registrationNumber, accessCode, action } = parsed.data;
  const registration = await prisma.registration.findUnique({
    where: { registrationNumber },
    include: { applicant: { select: { fullName: true } }, selectionResult: { select: { status: true, publishedAt: true } }, reRegistration: true },
  });
  if (!registration || registration.selectionResult?.status !== 'ACCEPTED' || !registration.selectionResult.publishedAt) {
    return NextResponse.json({ error: 'Data daftar ulang tidak ditemukan atau hasil belum diumumkan.' }, { status: 404 });
  }
  const token = await prisma.registrationAccessToken.findFirst({
    where: { registrationId: registration.id, tokenHash: hashToken(accessCode), expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  if (!token) return NextResponse.json({ error: 'Kode akses tidak valid atau sudah kedaluwarsa.' }, { status: 401 });
  if (action === 'CONFIRM') {
    if (registration.reRegistration?.status === 'COMPLETED') return NextResponse.json({ error: 'Daftar ulang sudah diselesaikan.' }, { status: 409 });
    await prisma.reRegistration.upsert({
      where: { registrationId: registration.id },
      create: { registrationId: registration.id, status: 'IN_PROGRESS', confirmedAt: new Date(), startedAt: new Date(), paymentRequired: false, feeAmount: 0, paymentStatus: 'NOT_REQUIRED' },
      update: { status: 'IN_PROGRESS', confirmedAt: new Date(), startedAt: registration.reRegistration?.startedAt ?? new Date() },
    });
  }
  const current = await prisma.reRegistration.findUnique({ where: { registrationId: registration.id } });
  return NextResponse.json({ ok: true, applicantName: registration.applicant.fullName, registrationNumber: registration.registrationNumber, status: current?.status ?? 'NOT_STARTED', paymentRequired: current?.paymentRequired ?? false, feeAmount: current?.feeAmount.toString() ?? '0', paymentStatus: current?.paymentStatus ?? 'NOT_REQUIRED', notes: current?.notes ?? null, confirmedAt: current?.confirmedAt?.toISOString() ?? null }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}
