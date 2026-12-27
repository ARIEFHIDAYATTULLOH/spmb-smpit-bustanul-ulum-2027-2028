import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { SimplePdfBuilder } from '@/lib/pdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function makePdf(payment: {
  receiptNumber: string;
  registration: {
    registrationNumber: string;
    applicant: { fullName: string };
    feeAssessment: { academicYearCode: string } | null;
  };
  component: string;
  amount: unknown;
  method: string;
  reference: string | null;
  paidAt: Date;
  verifiedAt: Date | null;
  verifier: { name: string } | null;
  sppPeriods: { monthCode: string }[];
}): Promise<Uint8Array> {
  const money = `Rp ${Number(payment.amount).toLocaleString('id-ID')}`;
  const component =
    payment.component === 'BUILDING' ? 'Bangunan' : payment.component === 'PANGKAL' ? 'Pangkal' : 'SPP';

  const pdf = await SimplePdfBuilder.create({
    title: `Kuitansi ${payment.receiptNumber}`,
    author: 'SPMB SMP IT Bustanul Ulum',
    margin: 52,
  });

  pdf.header('SMP IT BUSTANUL ULUM', 'KUITANSI PEMBAYARAN PENDIDIKAN');
  pdf.keyValue('Nomor kuitansi', payment.receiptNumber, 165);
  pdf.keyValue('Nomor pendaftaran', payment.registration.registrationNumber, 165);
  pdf.keyValue('Nama calon siswa', payment.registration.applicant.fullName, 165);
  pdf.keyValue('Tahun pelajaran', payment.registration.feeAssessment?.academicYearCode || '-', 165);
  pdf.keyValue('Komponen', component, 165);
  pdf.keyValue('Nominal diterima', money, 165);
  pdf.keyValue('Metode pembayaran', payment.method.replace('_', ' '), 165);
  pdf.keyValue('Referensi', payment.reference || '-', 165);
  pdf.keyValue('Tanggal pembayaran', new Date(payment.paidAt).toLocaleString('id-ID'), 165);
  if (payment.sppPeriods.length) {
    pdf.keyValue('Periode SPP', payment.sppPeriods.map((p) => p.monthCode).join(', '), 165);
  }
  pdf.keyValue('Diverifikasi pada', payment.verifiedAt ? new Date(payment.verifiedAt).toLocaleString('id-ID') : '-', 165);
  pdf.keyValue('Petugas verifikasi', payment.verifier?.name || '-', 165);

  pdf.spacer(12);
  pdf.line(
    'Kuitansi ini diterbitkan oleh sistem SPMB. Simpan sebagai bukti pembayaran yang sah setelah diverifikasi.',
    { size: 9, muted: true },
  );
  pdf.spacer(24);
  pdf.line('Panitia SPMB', { size: 10, align: 'right' });

  return pdf.save();
}

export async function GET(_request: Request, context: { params: Promise<{ paymentId: string }> }) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('FINANCE', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const { paymentId } = await context.params;
  const payment = await prisma.paymentTransaction.findUnique({
    where: { id: paymentId },
    include: {
      registration: {
        include: {
          applicant: { select: { fullName: true } },
          feeAssessment: { select: { academicYearCode: true } },
        },
      },
      verifier: { select: { name: true } },
      sppPeriods: { orderBy: { monthCode: 'asc' } },
    },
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

  const bytes = await makePdf({
    ...payment,
    receiptNumber,
  });
  const safeReceiptNumber = receiptNumber.replace(/[^A-Za-z0-9._-]/g, '_');
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${safeReceiptNumber}.pdf"`,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
