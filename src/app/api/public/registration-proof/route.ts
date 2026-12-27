import { NextRequest, NextResponse } from 'next/server';
import { DocumentStatus } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { hashToken } from '@/lib/auth/crypto';
import { SimplePdfBuilder } from '@/lib/pdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({
  registrationNumber: z.string().trim().min(5).max(40),
  accessCode: z.string().trim().min(12).max(128),
});

const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draf',
  SUBMITTED: 'Terkirim - Menunggu Verifikasi',
  UNDER_REVIEW: 'Sedang Diverifikasi Panitia',
  NEEDS_REVISION: 'Perlu Perbaikan Dokumen',
  VERIFIED: 'Berkas Terverifikasi',
  IN_SELECTION: 'Dalam Proses Seleksi',
  ACCEPTED: 'Diterima',
  WAITLISTED: 'Cadangan',
  REJECTED: 'Belum Diterima',
  RE_REGISTERED: 'Sudah Daftar Ulang',
  WITHDRAWN: 'Mengundurkan Diri',
};

const DOC_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Menunggu Pemeriksaan',
  APPROVED: 'Disetujui',
  NEEDS_REVISION: 'Perlu Perbaikan',
  REJECTED: 'Ditolak',
};

const formatDateId = (value: Date | null | undefined) =>
  value
    ? new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'Asia/Jakarta',
      }).format(value)
    : '-';

export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Nomor pendaftaran atau kode akses tidak valid.' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const { registrationNumber, accessCode } = parsed.data;
  const prisma = await getDb();

  const [registration, settings] = await Promise.all([
    prisma.registration.findUnique({
      where: { registrationNumber },
      select: {
        registrationNumber: true,
        status: true,
        submittedAt: true,
        academicYear: { select: { code: true, name: true } },
        wave: { select: { name: true } },
        applicant: {
          select: {
            fullName: true,
            nisn: true,
            gender: true,
            birthPlace: true,
            birthDate: true,
            address: true,
            village: true,
            district: true,
            regency: true,
            province: true,
            previousSchool: { select: { name: true } },
            parents: { orderBy: { type: 'asc' }, select: { type: true, fullName: true, phone: true } },
          },
        },
        documents: {
          where: { archivedAt: null },
          orderBy: { uploadedAt: 'desc' },
          select: {
            type: true,
            status: true,
            requirement: { select: { label: true } },
          },
        },
        accessTokens: {
          where: {
            tokenHash: hashToken(accessCode),
            usedAt: null,
            expiresAt: { gt: new Date() },
          },
          select: { id: true },
          take: 1,
        },
      },
    }),
    prisma.siteSetting.findMany({
      where: {
        key: { in: ['public.schoolName', 'public.schoolAddress', 'public.schoolPhone'] },
      },
    }),
  ]);

  if (!registration || registration.accessTokens.length === 0) {
    return NextResponse.json(
      { error: 'Nomor pendaftaran tidak ditemukan atau kode akses tidak valid.' },
      { status: 404, headers: { 'Cache-Control': 'private, no-store, max-age=0' } },
    );
  }

  const settingMap: Record<string, string> = {};
  for (const item of settings) {
    settingMap[item.key.replace('public.', '')] = typeof item.value === 'string' ? item.value : '';
  }

  const schoolName = settingMap.schoolName || 'SMP IT Bustanul Ulum';
  const schoolAddress = settingMap.schoolAddress || 'Terbanggi Besar';

  const latestByType = new Map<string, (typeof registration.documents)[number]>();
  for (const doc of registration.documents) {
    if (!latestByType.has(doc.type)) latestByType.set(doc.type, doc);
  }
  const activeDocs = [...latestByType.values()];

  const pdf = await SimplePdfBuilder.create({
    title: `Kartu Bukti Pendaftaran ${registration.registrationNumber}`,
    author: schoolName,
  });

  pdf.header(
    'KARTU BUKTI PENDAFTARAN SPMB',
    `${schoolName} - Tahun Pelajaran ${registration.academicYear.code}`,
  );

  pdf.sectionTitle('Informasi Pendaftaran');
  pdf.keyValue('Nomor Pendaftaran', registration.registrationNumber);
  pdf.keyValue('Tahun Pelajaran', `${registration.academicYear.name} (${registration.academicYear.code})`);
  pdf.keyValue('Gelombang', registration.wave.name);
  pdf.keyValue('Tanggal Daftar', formatDateId(registration.submittedAt));
  pdf.keyValue('Status Saat Ini', STATUS_LABELS[registration.status] ?? registration.status);
  pdf.keyValue('Biaya Pendaftaran', 'Rp 0 (Gratis)');

  pdf.spacer(6);
  pdf.sectionTitle('Data Calon Murid');
  pdf.keyValue('Nama Lengkap', registration.applicant.fullName);
  pdf.keyValue('NISN', registration.applicant.nisn || '-');
  pdf.keyValue('Jenis Kelamin', registration.applicant.gender === 'MALE' ? 'Laki-laki' : 'Perempuan');
  pdf.keyValue(
    'Tempat, Tanggal Lahir',
    `${registration.applicant.birthPlace || '-'}, ${formatDateId(registration.applicant.birthDate)}`,
  );
  pdf.keyValue('Sekolah Asal', registration.applicant.previousSchool?.name || '-');
  const fullAddress = [
    registration.applicant.address,
    registration.applicant.village,
    registration.applicant.district,
    registration.applicant.regency,
    registration.applicant.province,
  ]
    .filter(Boolean)
    .join(', ');
  pdf.keyValue('Alamat', fullAddress || '-');

  const primaryParent = registration.applicant.parents[0];
  if (primaryParent) {
    pdf.keyValue('Orang Tua / Wali', `${primaryParent.fullName}${primaryParent.phone ? ` (${primaryParent.phone})` : ''}`);
  }

  pdf.spacer(6);
  pdf.sectionTitle('Ringkasan Dokumen Terunggah');
  if (activeDocs.length === 0) {
    pdf.line('Belum ada dokumen yang diunggah. Lengkapi dokumen melalui halaman Cek Status menggunakan nomor pendaftaran dan kode akses pribadi Anda.');
  } else {
    for (const doc of activeDocs) {
      const label = doc.requirement?.label ?? doc.type;
      const statusText = DOC_STATUS_LABELS[doc.status as DocumentStatus] ?? doc.status;
      pdf.keyValue(label, statusText);
    }
  }

  pdf.spacer(10);
  pdf.divider();
  pdf.line(
    `Simpan kartu bukti ini dan kode akses pribadi Anda secara aman. Gunakan nomor pendaftaran dan kode akses pada halaman Cek Status (${schoolName}, ${schoolAddress}) untuk memantau verifikasi atau mengunggah perbaikan berkas. Dicetak pada ${formatDateId(new Date())}.`,
    { size: 9, muted: true },
  );

  const bytes = await pdf.save();
  const safeFileName = registration.registrationNumber.replace(/[^A-Za-z0-9_-]/g, '');

  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="bukti-pendaftaran-${safeFileName}.pdf"`,
      'Content-Length': String(bytes.byteLength),
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
