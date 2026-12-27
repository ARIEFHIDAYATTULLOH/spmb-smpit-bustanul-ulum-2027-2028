import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import PDFDocument from 'pdfkit';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function makePdf(payment: {
  receiptNumber: string; registration: { registrationNumber: string; applicant: { fullName: string }; feeAssessment: { academicYearCode: string } | null };
  component: string; amount: unknown; method: string; reference: string | null; paidAt: Date;
  verifiedAt: Date | null; verifier: { name: string } | null; sppPeriods: { monthCode: string }[];
}) {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 52, info: { Title: `Kuitansi ${payment.receiptNumber}`, Author: 'SPMB SMP IT Bustanul Ulum' } });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const money = `Rp ${Number(payment.amount).toLocaleString('id-ID')}`;
    const component = payment.component === 'BUILDING' ? 'Bangunan' : payment.component === 'PANGKAL' ? 'Pangkal' : 'SPP';
    doc.fontSize(17).fillColor('#073d32').text('SMP IT BUSTANUL ULUM', { align: 'center' });
    doc.moveDown(0.3).fontSize(10).fillColor('#555').text('KUITANSI PEMBAYARAN PENDIDIKAN', { align: 'center' });
    doc.moveDown(1).strokeColor('#b69a55').moveTo(52, doc.y).lineTo(543, doc.y).stroke();
    doc.moveDown(1);
    const row = (label: string, value: string) => { doc.fontSize(10).fillColor('#666').text(label, 52, doc.y, { continued: true, width: 150 }); doc.fontSize(11).fillColor('#222').text(value); doc.moveDown(0.65); };
    row('Nomor kuitansi', payment.receiptNumber);
    row('Nomor pendaftaran', payment.registration.registrationNumber);
    row('Nama calon siswa', payment.registration.applicant.fullName);
    row('Tahun pelajaran', payment.registration.feeAssessment?.academicYearCode || '-');
    row('Komponen', component);
    row('Nominal diterima', money);
    row('Metode pembayaran', payment.method.replace('_', ' '));
    row('Referensi', payment.reference || '-');
    row('Tanggal pembayaran', new Date(payment.paidAt).toLocaleString('id-ID'));
    if (payment.sppPeriods.length) row('Periode SPP', payment.sppPeriods.map((p) => p.monthCode).join(', '));
    row('Diverifikasi pada', payment.verifiedAt ? new Date(payment.verifiedAt).toLocaleString('id-ID') : '-');
    row('Petugas verifikasi', payment.verifier?.name || '-');
    doc.moveDown(1).fontSize(9).fillColor('#666').text('Kuitansi ini diterbitkan oleh sistem SPMB. Simpan sebagai bukti pembayaran yang sah setelah diverifikasi.', { align: 'left' });
    doc.moveDown(2).fontSize(10).fillColor('#222').text('Panitia SPMB', { align: 'right' });
    doc.end();
  });
}

export async function GET(_request: Request, context: { params: Promise<{ paymentId: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const { paymentId } = await context.params;
  const payment = await prisma.paymentTransaction.findUnique({
    where: { id: paymentId },
    include: { registration: { include: { applicant: { select: { fullName: true } }, feeAssessment: { select: { academicYearCode: true } } } }, verifier: { select: { name: true } }, sppPeriods: { orderBy: { monthCode: 'asc' } } },
  });
  if (!payment || payment.status !== 'VERIFIED') {
    return NextResponse.json(
      { error: 'Kuitansi hanya tersedia untuk pembayaran yang sudah diverifikasi.' },
      { status: 409 },
    );
  }

  const receiptNumber = payment.receiptNumber;

  if (!receiptNumber) {
    return NextResponse.json(
      { error: 'Nomor kuitansi belum tersedia.' },
      { status: 409 },
    );
  }

  const pdf = await makePdf({
    ...payment,
    receiptNumber,
  });
  const safeReceiptNumber = receiptNumber.replace(/[^A-Za-z0-9._-]/g, '_');
  return new Response(new Uint8Array(pdf), { headers: {
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="${safeReceiptNumber}.pdf"`,
    'Content-Length': String(pdf.byteLength),
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
  } });
}
