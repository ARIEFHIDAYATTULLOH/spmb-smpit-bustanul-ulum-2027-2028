import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import ExcelJS from 'exceljs';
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
  const registrationWhere = { ...(yearId ? { academicYearId: yearId } : {}), ...(waveId ? { waveId } : {}), ...(from || to ? { submittedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) };
  const paymentWhere = { registration: { ...(yearId ? { academicYearId: yearId } : {}), ...(waveId ? { waveId } : {}) }, ...(from || to ? { paidAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}) };
  const [registrations, payments, year] = await Promise.all([
    prisma.registration.findMany({ where: registrationWhere, include: { applicant: { select: { fullName: true, nik: true, nisn: true, phone: true } }, wave: { select: { name: true } }, selectionResult: { select: { status: true, finalScore: true, publishedAt: true } }, feeAssessment: { select: { amountDueAfterSpecial: true, amountDueIfSettled: true } } }, orderBy: { submittedAt: 'asc' } }),
    prisma.paymentTransaction.findMany({ where: paymentWhere, include: { registration: { include: { applicant: { select: { fullName: true } } } } }, orderBy: { paidAt: 'asc' } }),
    yearId ? prisma.academicYear.findUnique({ where: { id: yearId }, select: { code: true } }) : null,
  ]);
  const wb = new ExcelJS.Workbook(); wb.creator = 'SPMB SMP IT Bustanul Ulum'; wb.created = new Date();
  const summary = wb.addWorksheet('Ringkasan');
  summary.addRows([
    ['LAPORAN SPMB SMP IT BUSTANUL ULUM'],
    ['Tahun Pelajaran', year?.code || 'Semua tahun pelajaran'],
    ['Gelombang', waveId || 'Semua gelombang'],
    ['Periode pendaftaran', `${from?.toLocaleDateString('id-ID') || 'Awal'} - ${to?.toLocaleDateString('id-ID') || 'Sekarang'}`],
    ['Total pendaftar', registrations.length],
    ['Diterima', registrations.filter((r) => r.selectionResult?.status === 'ACCEPTED').length],
    ['Daftar tunggu', registrations.filter((r) => r.selectionResult?.status === 'WAITLISTED').length],
    ['Tidak diterima', registrations.filter((r) => r.selectionResult?.status === 'NOT_ACCEPTED').length],
    ['Penerimaan terverifikasi', payments.filter((p) => p.status === 'VERIFIED').reduce((s, p) => s + Number(p.amount), 0)],
  ]);
  summary.getColumn(1).width = 30; summary.getColumn(2).width = 42;
  summary.getRow(1).font = { bold: true, size: 14, color: { argb: 'FF073D32' } };
  const regSheet = wb.addWorksheet('Pendaftaran');
  regSheet.addRow(['No. Pendaftaran','Nama Calon Siswa','NIK','NISN','Telepon','Gelombang','Status Pendaftaran','Hasil Seleksi','Nilai Akhir','Tanggal Daftar','Tagihan Setelah Potongan','Tagihan Jika Pelunasan']);
  registrations.forEach((r) => regSheet.addRow([r.registrationNumber,r.applicant.fullName,r.applicant.nik || '',r.applicant.nisn || '',r.applicant.phone || '',r.wave.name,r.status,r.selectionResult?.status || 'BELUM DIPUTUSKAN',r.selectionResult?.finalScore ? Number(r.selectionResult.finalScore) : '',r.submittedAt,r.feeAssessment ? Number(r.feeAssessment.amountDueAfterSpecial) : '',r.feeAssessment ? Number(r.feeAssessment.amountDueIfSettled) : '']));
  regSheet.columns.forEach((c) => { c.width = 20; }); regSheet.getColumn(2).width = 30; regSheet.getRow(1).font = { bold: true };
  const paySheet = wb.addWorksheet('Pembayaran');
  paySheet.addRow(['Tanggal','No. Pendaftaran','Nama','Komponen','Nominal','Status','Metode','Referensi','No. Kuitansi']);
  payments.forEach((p) => paySheet.addRow([p.paidAt,p.registration.registrationNumber,p.registration.applicant.fullName,p.component,Number(p.amount),p.status,p.method,p.reference || '',p.receiptNumber || '']));
  paySheet.columns.forEach((c) => { c.width = 22; }); paySheet.getColumn(3).width = 30; paySheet.getRow(1).font = { bold: true };
  const buffer = Buffer.from(await wb.xlsx.writeBuffer());
  return new Response(new Uint8Array(buffer), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="LAPORAN-SPMB-${year?.code?.replace('/','-') || 'SEMUA'}.xlsx"`, 'Content-Length': String(buffer.byteLength), 'Cache-Control': 'private, no-store' } });
}
