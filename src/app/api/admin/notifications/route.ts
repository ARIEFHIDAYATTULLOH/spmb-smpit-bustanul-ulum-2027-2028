import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const templates = {
  REGISTRATION_RECEIVED: 'Assalamu’alaikum {nama_wali}, kami telah menerima pendaftaran {nama_siswa} dengan nomor {nomor_pendaftaran} untuk SPMB SMP IT Bustanul Ulum tahun pelajaran {tahun}. Terima kasih.',
  DOCUMENT_REVISION: 'Assalamu’alaikum {nama_wali}, berkas pendaftaran {nama_siswa} (nomor {nomor_pendaftaran}) memerlukan perbaikan. Silakan masuk ke tautan akses pendaftaran untuk melengkapi atau memperbaiki dokumen. Catatan panitia: {catatan}.',
  DOCUMENT_VERIFIED: 'Assalamu’alaikum {nama_wali}, dokumen pendaftaran {nama_siswa} (nomor {nomor_pendaftaran}) telah diverifikasi. Informasi tahap berikutnya akan disampaikan melalui kanal resmi sekolah.',
  SELECTION_RESULT: 'Assalamu’alaikum {nama_wali}, hasil seleksi SPMB untuk {nama_siswa} dengan nomor {nomor_pendaftaran} telah diumumkan. Silakan periksa halaman hasil seleksi melalui website resmi sekolah menggunakan nomor pendaftaran dan NISN.',
  REREGISTRATION_REMINDER: 'Assalamu’alaikum {nama_wali}, kami mengingatkan proses daftar ulang {nama_siswa} (nomor {nomor_pendaftaran}). Mohon periksa informasi dan batas waktu daftar ulang melalui website resmi SPMB SMP IT Bustanul Ulum.',
} as const;
const schema = z.object({ registrationNumber: z.string().trim().min(5).max(40), templateKey: z.enum(['REGISTRATION_RECEIVED','DOCUMENT_REVISION','DOCUMENT_VERIFIED','SELECTION_RESULT','REREGISTRATION_REMINDER']), notes: z.string().trim().max(1000).optional().default(''), channel: z.literal('WHATSAPP').default('WHATSAPP') });
function allowed(role: string) { return ['SUPER_ADMIN','ADMIN','PANITIA','VERIFIKATOR'].includes(role); }
function phoneForWhatsApp(raw: string) { let n = raw.replace(/\D/g, ''); if (n.startsWith('0')) n = `62${n.slice(1)}`; if (n.startsWith('8')) n = `62${n}`; return n; }
export async function GET() {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('TASKS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !allowed(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 403 });
  const logs = await prisma.notificationLog.findMany({ orderBy: { createdAt: 'desc' }, take: 100, select: { id: true, templateKey: true, recipientName: true, recipientAddress: true, message: true, status: true, sentAt: true, createdAt: true, registration: { select: { registrationNumber: true } }, createdBy: { select: { name: true } } } });
  return NextResponse.json({ logs, templates: Object.keys(templates) });
}
export async function POST(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('TASKS', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !allowed(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Data notifikasi tidak valid.' }, { status: 400 });
  const registration = await prisma.registration.findUnique({ where: { registrationNumber: parsed.data.registrationNumber }, include: { applicant: { include: { parents: { orderBy: { type: 'asc' } } } }, academicYear: true } });
  if (!registration) return NextResponse.json({ error: 'Pendaftaran tidak ditemukan.' }, { status: 404 });
  const parent = registration.applicant.parents.find(p => p.phone) ?? null;
  if (!parent?.phone) return NextResponse.json({ error: 'Nomor WhatsApp wali belum tersedia pada data pendaftar.' }, { status: 422 });
  const phone = phoneForWhatsApp(parent.phone);
  if (phone.length < 10 || phone.length > 15) return NextResponse.json({ error: 'Format nomor telepon wali tidak valid.' }, { status: 422 });
  const template = templates[parsed.data.templateKey];
  const message = template.replaceAll('{nama_wali}', parent.fullName).replaceAll('{nama_siswa}', registration.applicant.fullName).replaceAll('{nomor_pendaftaran}', registration.registrationNumber).replaceAll('{tahun}', registration.academicYear.code).replaceAll('{catatan}', parsed.data.notes || 'Silakan periksa kembali persyaratan dokumen.');
  const log = await prisma.notificationLog.create({ data: { registrationId: registration.id, createdById: session.user.id, channel: 'WHATSAPP', templateKey: parsed.data.templateKey, recipientName: parent.fullName, recipientAddress: phone, message } });
  await writeAuditLog({ actorId: session.user.id, action: 'NOTIFICATION_PREPARED', entityType: 'NotificationLog', entityId: log.id, afterData: { registrationNumber: registration.registrationNumber, templateKey: parsed.data.templateKey, channel: 'WHATSAPP' } });
  return NextResponse.json({ log, whatsappUrl: `https://wa.me/${phone}?text=${encodeURIComponent(message)}` }, { status: 201 });
}
export async function PATCH(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('TASKS', 'EDIT');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN','ADMIN','PANITIA'].includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses untuk memperbarui status pengiriman.' }, { status: 403 });
  const body = z.object({ id: z.string().min(1), status: z.enum(['SENT','FAILED','CANCELLED']), failureReason: z.string().trim().max(500).optional() }).safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'Status notifikasi tidak valid.' }, { status: 400 });
  const existing = await prisma.notificationLog.findUnique({ where: { id: body.data.id } });
  if (!existing) return NextResponse.json({ error: 'Riwayat notifikasi tidak ditemukan.' }, { status: 404 });
  if (existing.status !== 'PREPARED') return NextResponse.json({ error: 'Status notifikasi ini sudah final.' }, { status: 409 });
  const updated = await prisma.notificationLog.update({ where: { id: existing.id }, data: { status: body.data.status, sentAt: body.data.status === 'SENT' ? new Date() : null, failureReason: body.data.status === 'FAILED' ? body.data.failureReason ?? 'Ditandai gagal oleh petugas.' : null } });
  await writeAuditLog({ actorId: session.user.id, action: `NOTIFICATION_${body.data.status}`, entityType: 'NotificationLog', entityId: updated.id, afterData: { status: updated.status } });
  return NextResponse.json({ ok: true, log: updated });
}
