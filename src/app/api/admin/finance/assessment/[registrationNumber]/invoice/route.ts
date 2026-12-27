import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { SimplePdfBuilder } from '@/lib/pdf';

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
  if (!registration || !a || a.status !== 'ISSUED') {
    return NextResponse.json({ error: 'Tagihan belum diterbitkan atau tidak ditemukan.' }, { status: 404 });
  }

  const money = (v: unknown) => `Rp ${Number(v).toLocaleString('id-ID')}`;
  const pdf = await SimplePdfBuilder.create({
    title: `Tagihan ${registration.registrationNumber}`,
    author: 'SPMB SMP IT Bustanul Ulum',
    margin: 48,
  });

  pdf.header('SMP IT BUSTANUL ULUM', 'RINCIAN TAGIHAN DAFTAR ULANG');
  pdf.line(`Nomor pendaftaran: ${registration.registrationNumber}`, { muted: true });
  pdf.line(`Nama calon siswa: ${registration.applicant.fullName}`, { muted: true });
  pdf.line(`Tahun pelajaran: ${a.academicYearCode}`, { muted: true });
  pdf.line(`Level pekerjaan orang tua: ${a.occupationLevelName}`, { muted: true });
  pdf.spacer(12);

  pdf.keyValue('SPP 12 bulan (sebelum potongan)', money(a.sppGross), 270);
  pdf.keyValue('Potongan khusus SPP', money(a.specialDiscountSpp), 270);
  pdf.keyValue('SPP setelah potongan khusus', money(a.sppAfterSpecial), 270);
  pdf.keyValue('Bangunan (sebelum potongan)', money(a.buildingGross), 270);
  pdf.keyValue('Potongan khusus bangunan', money(a.specialDiscountBuilding), 270);
  pdf.keyValue('Bangunan setelah potongan khusus', money(a.buildingAfterSpecial), 270);
  pdf.keyValue('Pangkal (tanpa potongan)', money(a.pangkalGross), 270);

  pdf.spacer(4);
  pdf.divider();
  pdf.keyValue('Total tagihan setelah potongan khusus', money(a.amountDueAfterSpecial), 270);
  pdf.keyValue('Potensi diskon pelunasan SPP', money(a.settlementDiscountSpp), 270);
  pdf.keyValue('Potensi diskon pelunasan bangunan', money(a.settlementDiscountBuilding), 270);
  pdf.keyValue('Total jika syarat diskon pelunasan terpenuhi', money(a.amountDueIfSettled), 270);

  pdf.spacer(12);
  pdf.line(
    'Diskon pelunasan hanya diberikan setelah SPP 12 bulan, bangunan, dan pangkal lunas serta seluruh pembayaran diverifikasi. Diskon pelunasan hanya mengurangi SPP dan bangunan. Pangkal tidak mendapat potongan.',
    { size: 9, muted: true },
  );
  pdf.spacer(10);
  pdf.line('Dokumen ini merupakan rincian tagihan, bukan bukti pelunasan.', { size: 9, muted: true, align: 'center' });

  const bytes = await pdf.save();
  const safeRegNumber = registration.registrationNumber.replace(/[^A-Za-z0-9._-]/g, '_');
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="TAGIHAN-${safeRegNumber}.pdf"`,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
