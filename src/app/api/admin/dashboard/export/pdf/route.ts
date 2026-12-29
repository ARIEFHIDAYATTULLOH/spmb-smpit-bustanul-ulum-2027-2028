import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { SimplePdfBuilder } from '@/lib/pdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const roles = ['SUPER_ADMIN', 'ADMIN', 'PANITIA', 'VERIFIKATOR'];

function parseDate(v: string | null, end = false) {
  if (!v) return null;
  const d = new Date(`${v}T${end ? '23:59:59.999' : '00:00:00.000'}+07:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REPORTS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !roles.includes(session.user.role)) {
    return NextResponse.json({ error: 'Tidak memiliki akses ekspor.' }, { status: 403 });
  }
  const p = request.nextUrl.searchParams;
  const yearId = p.get('academicYearId') || undefined;
  const waveId = p.get('waveId') || undefined;
  const from = parseDate(p.get('from'));
  const to = parseDate(p.get('to'), true);
  if ((p.get('from') && !from) || (p.get('to') && !to) || (from && to && from > to)) {
    return NextResponse.json({ error: 'Rentang tanggal tidak valid.' }, { status: 400 });
  }
  const regWhere = {
    ...(yearId ? { academicYearId: yearId } : {}),
    ...(waveId ? { waveId } : {}),
    ...(from || to ? { submittedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
  };
  const payWhere = {
    registration: { ...(yearId ? { academicYearId: yearId } : {}), ...(waveId ? { waveId } : {}) },
    ...(from || to ? { paidAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
  };
  const [registrations, payments, year] = await Promise.all([
    prisma.registration.findMany({ where: regWhere, include: { selectionResult: true }, orderBy: { submittedAt: 'asc' } }),
    prisma.paymentTransaction.findMany({ where: payWhere }),
    yearId ? prisma.academicYear.findUnique({ where: { id: yearId }, select: { code: true } }) : null,
  ]);
  const statusCount = (s: string) => registrations.filter((r) => r.selectionResult?.status === s).length;
  const revenue = payments.filter((x) => x.status === 'VERIFIED').reduce((sum, x) => sum + Number(x.amount), 0);

  const pdf = await SimplePdfBuilder.create({
    title: 'Laporan Statistik SPMB',
    author: 'SMP IT Bustanul Ulum',
    margin: 48,
  });

  pdf.header('SMP IT BUSTANUL ULUM', 'LAPORAN STATISTIK SPMB');
  pdf.line(`Tahun Pelajaran: ${year?.code || 'Semua tahun pelajaran'}`);
  pdf.line(`Periode: ${from?.toLocaleDateString('id-ID') || 'Awal'} s.d. ${to?.toLocaleDateString('id-ID') || 'Sekarang'}`);
  pdf.spacer(8);

  pdf.sectionTitle('Statistik Pendaftaran');
  pdf.keyValue('Total pendaftar', String(registrations.length), 260);
  pdf.keyValue('Diterima', String(statusCount('ACCEPTED')), 260);
  pdf.keyValue('Daftar tunggu', String(statusCount('WAITLISTED')), 260);
  pdf.keyValue('Tidak diterima', String(statusCount('NOT_ACCEPTED')), 260);
  pdf.keyValue('Belum diputuskan', String(statusCount('UNDECIDED')), 260);

  pdf.sectionTitle('Statistik Penerimaan Keuangan');
  pdf.keyValue('Transaksi terverifikasi', String(payments.filter((x) => x.status === 'VERIFIED').length), 260);
  pdf.keyValue('Penerimaan terverifikasi', `Rp ${revenue.toLocaleString('id-ID')}`, 260);
  for (const component of ['SPP', 'BUILDING', 'PANGKAL']) {
    const total = payments
      .filter((x) => x.component === component && x.status === 'VERIFIED')
      .reduce((s, x) => s + Number(x.amount), 0);
    pdf.keyValue(component === 'BUILDING' ? 'Bangunan' : component, `Rp ${total.toLocaleString('id-ID')}`, 260);
  }

  pdf.spacer(12);
  pdf.line(
    'Laporan ini dihasilkan berdasarkan data aplikasi pada saat ekspor. Penerimaan keuangan hanya menghitung transaksi berstatus VERIFIED.',
    { size: 8, muted: true },
  );

  const bytes = await pdf.save();
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="LAPORAN-STATISTIK-SPMB.pdf"',
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
