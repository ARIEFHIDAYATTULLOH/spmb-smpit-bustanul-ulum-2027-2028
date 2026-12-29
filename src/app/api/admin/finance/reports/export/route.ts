import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import ExcelJS from 'exceljs';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const allowed = ['SUPER_ADMIN', 'ADMIN', 'PANITIA'];
const components = ['SPP', 'BUILDING', 'PANGKAL'] as const;

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function parseRange(request: NextRequest) {
  const fromText = request.nextUrl.searchParams.get('from') || '';
  const toText = request.nextUrl.searchParams.get('to') || '';
  if (!isRealDate(fromText) || !isRealDate(toText)) return null;
  const from = new Date(`${fromText}T00:00:00.000+07:00`);
  const to = new Date(`${toText}T23:59:59.999+07:00`);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to || to.getTime() - from.getTime() > 366 * 3 * 86400000) return null;
  return { from, to, fromText, toText };
}

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('REPORTS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !allowed.includes(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses ekspor laporan keuangan.' }, { status: 403 });
  const range = parseRange(request);
  if (!range) return NextResponse.json({ error: 'Rentang tanggal wajib valid dan maksimal tiga tahun.' }, { status: 400 });

  const academicYearId = request.nextUrl.searchParams.get('academicYearId') || undefined;
  const byAcademicYear = academicYearId ? { registration: { academicYearId } } : {};

  const [entries, payments, legacyCount, selectedYear] = await Promise.all([
    prisma.financeLedgerEntry.findMany({
      where: { createdAt: { gte: range.from, lte: range.to }, ...byAcademicYear },
      select: { id: true, paymentId: true, component: true, amount: true, eventType: true, reference: true, createdAt: true },
      orderBy: { createdAt: 'asc' }, take: 20000,
    }),
    prisma.paymentTransaction.findMany({
      where: { paidAt: { gte: range.from, lte: range.to }, ...byAcademicYear },
      select: { id: true, receiptNumber: true, component: true, amount: true, status: true, method: true, paidAt: true, verifiedAt: true, reference: true, registration: { select: { registrationNumber: true, applicant: { select: { fullName: true } } } } },
      orderBy: { paidAt: 'asc' }, take: 20000,
    }),
    prisma.paymentTransaction.count({ where: { status: 'VERIFIED', verifiedAt: { gte: range.from, lte: range.to }, ledgerEntries: { none: { eventType: 'PAYMENT_VERIFIED' } }, ...byAcademicYear } }),
    academicYearId
      ? prisma.academicYear.findUnique({ where: { id: academicYearId }, select: { code: true } })
      : Promise.resolve(null),
  ]);
  if (entries.length >= 20000 || payments.length >= 20000) return NextResponse.json({ error: 'Data melebihi batas ekspor 20.000 baris. Persempit periode laporan.' }, { status: 413 });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'SPMB SMP IT Bustanul Ulum';
  workbook.created = new Date();
  workbook.subject = 'Laporan keuangan dan rekonsiliasi';
  workbook.title = `Laporan Keuangan ${range.fromText} sampai ${range.toText}`;
  const moneyFormat = '"Rp" #,##0;[Red]("Rp" #,##0)';
  const styleHeader = (sheet: ExcelJS.Worksheet) => {
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF073D32' } };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    sheet.autoFilter = { from: 'A1', to: `${String.fromCharCode(64 + sheet.columnCount)}1` };
  };

  const yearLabel = selectedYear?.code ? ` ${selectedYear.code}` : ' SEMUA TAHUN AJARAN';
  const summary = workbook.addWorksheet('Ringkasan');
  summary.addRows([
    [`LAPORAN KEUANGAN SPMB${yearLabel}`],
    ['Periode', `${range.fromText} s.d. ${range.toText} (Asia/Jakarta)`],
    ['Dibuat pada', new Date().toISOString()],
    ['Catatan', 'Penerimaan bersih berasal dari ledger. Pembayaran pending/ditolak bukan pemasukan.'],
    ['Pembayaran VERIFIED tanpa ledger', legacyCount],
    [],
    ['Komponen', 'Pemasukan', 'Reversal', 'Saldo bersih', 'Jumlah entri ledger'],
  ]);
  const ledgerSum = (component: string, positive: boolean) => entries.filter((e) => e.component === component && (positive ? Number(e.amount) > 0 : Number(e.amount) < 0)).reduce((s, e) => s + Number(e.amount), 0);
  for (const component of components) {
    const inflow = ledgerSum(component, true);
    const reversal = Math.abs(ledgerSum(component, false));
    summary.addRow([component === 'BUILDING' ? 'Bangunan' : component === 'PANGKAL' ? 'Pangkal' : 'SPP', inflow, reversal, inflow - reversal, entries.filter((e) => e.component === component).length]);
  }
  const totalRow = summary.addRow(['TOTAL', ...[2, 3, 4].map((col) => components.reduce((s, component) => s + Number(summary.getCell(8 + components.indexOf(component), col).value || 0), 0)), entries.length]);
  totalRow.font = { bold: true };
  for (let row = 8; row <= 11; row++) for (const col of [2, 3, 4]) summary.getCell(row, col).numFmt = moneyFormat;
  summary.columns = [{ width: 34 }, { width: 22 }, { width: 22 }, { width: 22 }, { width: 22 }];
  summary.getRow(7).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  summary.getRow(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF073D32' } };

  const ledger = workbook.addWorksheet('Buku Besar');
  ledger.addRow(['ID Entri', 'ID Pembayaran', 'Komponen', 'Jenis Peristiwa', 'Nominal', 'Referensi', 'Waktu (WIB)']);
  for (const e of entries) ledger.addRow([e.id, e.paymentId, e.component, e.eventType, Number(e.amount), e.reference || '', e.createdAt]);
  styleHeader(ledger);
  ledger.columns = [{ width: 30 }, { width: 30 }, { width: 18 }, { width: 24 }, { width: 20, style: { numFmt: moneyFormat } }, { width: 32 }, { width: 24, style: { numFmt: 'dd/mm/yyyy hh:mm:ss' } }];

  const tx = workbook.addWorksheet('Transaksi Pembayaran');
  tx.addRow(['Tanggal Bayar', 'Nomor Pendaftaran', 'Nama Calon Murid', 'Komponen', 'Nominal', 'Status', 'Metode', 'Nomor Kuitansi', 'Referensi', 'Terverifikasi Pada']);
  for (const p of payments) tx.addRow([p.paidAt, p.registration.registrationNumber, p.registration.applicant.fullName, p.component, Number(p.amount), p.status, p.method, p.receiptNumber || '', p.reference || '', p.verifiedAt || '']);
  styleHeader(tx);
  tx.columns = [{ width: 22, style: { numFmt: 'dd/mm/yyyy hh:mm:ss' } }, { width: 24 }, { width: 32 }, { width: 18 }, { width: 20, style: { numFmt: moneyFormat } }, { width: 24 }, { width: 18 }, { width: 26 }, { width: 28 }, { width: 22, style: { numFmt: 'dd/mm/yyyy hh:mm:ss' } }];

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `laporan-keuangan-${range.fromText}-${range.toText}.xlsx`;
  return new NextResponse(new Uint8Array(buffer), { status: 200, headers: {
    'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Cache-Control': 'no-store',
  } });
}
