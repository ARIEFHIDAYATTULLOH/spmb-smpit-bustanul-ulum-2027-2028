import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import PDFDocument from 'pdfkit';
import { getDb } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, context: { params: Promise<{ registrationNumber: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const { registrationNumber } = await context.params;
  const registration = await prisma.registration.findUnique({
    where: { registrationNumber },
    include: { applicant: { select: { fullName: true } }, feeAssessment: true },
  });
  const a = registration?.feeAssessment;
  if (!registration || !a || a.status !== 'ISSUED') return NextResponse.json({ error: 'Tagihan belum diterbitkan atau tidak ditemukan.' }, { status: 404 });
  const pdf = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48, info: { Title: `Tagihan ${registrationNumber}`, Author: 'SPMB SMP IT Bustanul Ulum' } });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    const money = (v: unknown) => `Rp ${Number(v).toLocaleString('id-ID')}`;
    const row = (label: string, value: unknown) => { doc.fontSize(10).fillColor('#555').text(label, 52, doc.y, { continued: true, width: 260 }); doc.fontSize(10).fillColor('#222').text(money(value)); doc.moveDown(0.55); };
    doc.fontSize(17).fillColor('#073d32').text('SMP IT BUSTANUL ULUM', { align: 'center' });
    doc.moveDown(0.3).fontSize(10).fillColor('#555').text('RINCIAN TAGIHAN DAFTAR ULANG', { align: 'center' });
    doc.moveDown(1).strokeColor('#b69a55').moveTo(52, doc.y).lineTo(543, doc.y).stroke(); doc.moveDown(1);
    doc.fontSize(10).fillColor('#555').text(`Nomor pendaftaran: ${registration.registrationNumber}`);
    doc.text(`Nama calon siswa: ${registration.applicant.fullName}`);
    doc.text(`Tahun pelajaran: ${a.academicYearCode}`);
    doc.text(`Level pekerjaan orang tua: ${a.occupationLevelName}`);
    doc.moveDown(1);
    row('SPP 12 bulan (sebelum potongan)', a.sppGross);
    row('Potongan khusus SPP', a.specialDiscountSpp);
    row('SPP setelah potongan khusus', a.sppAfterSpecial);
    row('Bangunan (sebelum potongan)', a.buildingGross);
    row('Potongan khusus bangunan', a.specialDiscountBuilding);
    row('Bangunan setelah potongan khusus', a.buildingAfterSpecial);
    row('Pangkal (tanpa potongan)', a.pangkalGross);
    doc.moveDown(0.5).strokeColor('#ddd').moveTo(52, doc.y).lineTo(543, doc.y).stroke(); doc.moveDown(0.8);
    row('Total tagihan setelah potongan khusus', a.amountDueAfterSpecial);
    row('Potensi diskon pelunasan SPP', a.settlementDiscountSpp);
    row('Potensi diskon pelunasan bangunan', a.settlementDiscountBuilding);
    row('Total jika syarat diskon pelunasan terpenuhi', a.amountDueIfSettled);
    doc.moveDown(1).fontSize(9).fillColor('#666').text('Diskon pelunasan hanya diberikan setelah SPP 12 bulan, bangunan, dan pangkal lunas serta seluruh pembayaran diverifikasi. Diskon pelunasan hanya mengurangi SPP dan bangunan. Pangkal tidak mendapat potongan.', { width: 490 });
    doc.moveDown(1).fontSize(9).text('Dokumen ini merupakan rincian tagihan, bukan bukti pelunasan.', { align: 'center' });
    doc.end();
  });
  const safeRegNumber = registration.registrationNumber.replace(/[^A-Za-z0-9._-]/g, '_');
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="TAGIHAN-${safeRegNumber}.pdf"`, 'Content-Length': String(pdf.byteLength), 'Cache-Control': 'private, no-store, max-age=0', 'X-Content-Type-Options': 'nosniff' } });
}
