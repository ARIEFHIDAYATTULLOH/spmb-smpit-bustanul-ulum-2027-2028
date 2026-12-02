import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import PDFDocument from 'pdfkit';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const roles = ['SUPER_ADMIN', 'ADMIN', 'PANITIA', 'VERIFIKATOR'];
function parseDate(v: string | null, end = false) { if (!v) return null; const d = new Date(`${v}T${end ? '23:59:59.999' : '00:00:00.000'}+07:00`); return Number.isNaN(d.getTime()) ? null : d; }

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REPORTS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !roles.includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses ekspor.' }, { status: 403 });
  const p = request.nextUrl.searchParams;
  const yearId = p.get('academicYearId') || undefined, waveId = p.get('waveId') || undefined;
  const from = parseDate(p.get('from')), to = parseDate(p.get('to'), true);
  if ((p.get('from') && !from) || (p.get('to') && !to) || (from && to && from > to)) return NextResponse.json({ error: 'Rentang tanggal tidak valid.' }, { status: 400 });
  const regWhere = { ...(yearId ? { academicYearId: yearId } : {}), ...(waveId ? { waveId } : {}), ...(from || to ? { submittedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) };
  const payWhere = { registration: { ...(yearId ? { academicYearId: yearId } : {}), ...(waveId ? { waveId } : {}) }, ...(from || to ? { paidAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) };
  const [registrations, payments, year] = await Promise.all([
    prisma.registration.findMany({ where: regWhere, include: { selectionResult: true }, orderBy: { submittedAt: 'asc' } }),
    prisma.paymentTransaction.findMany({ where: payWhere }),
    yearId ? prisma.academicYear.findUnique({ where: { id: yearId }, select: { code: true } }) : null,
  ]);
  const statusCount = (s: string) => registrations.filter((r) => r.selectionResult?.status === s).length;
  const revenue = payments.filter((x) => x.status === 'VERIFIED').reduce((sum, x) => sum + Number(x.amount), 0);
  const pdf = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: 'Laporan Statistik SPMB', Author: 'SMP IT Bustanul Ulum' } });
    const chunks: Buffer[] = [];
    doc.on('data', (b: Buffer) => chunks.push(b)); doc.on('end', () => resolve(Buffer.concat(chunks))); doc.on('error', reject);
    doc.fontSize(17).fillColor('#073d32').text('SMP IT BUSTANUL ULUM', { align: 'center' });
    doc.moveDown(.3).fontSize(11).fillColor('#555').text('LAPORAN STATISTIK SPMB', { align: 'center' });
    doc.moveDown(1).fontSize(10).text(`Tahun Pelajaran: ${year?.code || 'Semua tahun pelajaran'}`);
    doc.text(`Periode: ${from?.toLocaleDateString('id-ID') || 'Awal'} s.d. ${to?.toLocaleDateString('id-ID') || 'Sekarang'}`);
    doc.moveDown(1).fontSize(12).fillColor('#073d32').text('Statistik Pendaftaran');
    const row = (label: string, value: string | number) => { doc.fontSize(10).fillColor('#333').text(label, 55, doc.y, { continued: true, width: 300 }); doc.text(String(value)); doc.moveDown(.5); };
    row('Total pendaftar', registrations.length); row('Diterima', statusCount('ACCEPTED')); row('Daftar tunggu', statusCount('WAITLISTED')); row('Tidak diterima', statusCount('NOT_ACCEPTED')); row('Belum diputuskan', statusCount('UNDECIDED'));
    doc.moveDown(.8).fontSize(12).fillColor('#073d32').text('Statistik Penerimaan Keuangan');
    row('Transaksi terverifikasi', payments.filter((x) => x.status === 'VERIFIED').length);
    row('Penerimaan terverifikasi', `Rp ${revenue.toLocaleString('id-ID')}`);
    for (const component of ['SPP','BUILDING','PANGKAL']) {
      const total = payments.filter((x) => x.component === component && x.status === 'VERIFIED').reduce((s,x)=>s+Number(x.amount),0);
      row(component === 'BUILDING' ? 'Bangunan' : component, `Rp ${total.toLocaleString('id-ID')}`);
    }
    doc.moveDown(1).fontSize(8).fillColor('#666').text('Laporan ini dihasilkan berdasarkan data aplikasi pada saat ekspor. Penerimaan keuangan hanya menghitung transaksi berstatus VERIFIED.', { width: 490 });
    doc.end();
  });
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="LAPORAN-STATISTIK-SPMB.pdf"', 'Content-Length': String(pdf.byteLength), 'Cache-Control': 'private, no-store' } });
}
