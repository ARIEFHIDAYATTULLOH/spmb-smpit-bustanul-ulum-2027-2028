import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
export const dynamic = 'force-dynamic';
const schema = z.object({ registrationNumber: z.string().trim().min(5).max(40), nisn: z.string().trim().regex(/^\d{10}$/) });
export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Nomor pendaftaran atau NISN tidak valid.' }, { status: 400 });
  const registration = await prisma.registration.findUnique({ where: { registrationNumber: parsed.data.registrationNumber }, select: { id: true, academicYearId: true, applicant: { select: { fullName: true, nisn: true } }, selectionResult: { select: { status: true, finalScore: true, publishedAt: true } } } });
  if (!registration || registration.applicant.nisn !== parsed.data.nisn || !registration.selectionResult?.publishedAt) return NextResponse.json({ error: 'Hasil belum tersedia atau data yang dimasukkan tidak cocok.' }, { status: 404 });
  return NextResponse.json({ ok: true, applicantName: registration.applicant.fullName, status: registration.selectionResult.status, finalScore: registration.selectionResult.finalScore?.toString() ?? null }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}
