import { authorizeApiModule } from '@/lib/auth/module-permissions';
import { NextRequest, NextResponse } from 'next/server';
import { Prisma, WaveStatus, DocumentType } from '@prisma/client';
import { z } from 'zod';
import { getDb } from '@/lib/db';
import { getCurrentStaff } from '@/lib/auth/session';
import { writeAuditLog } from '@/lib/auth/audit';
import { buildDataSnapshot, saveSnapshotToR2 } from '@/lib/backup/snapshot';

export const dynamic = 'force-dynamic';

const logoUrlSchema = z
  .string()
  .trim()
  .max(500)
  .default('')
  .refine(
    (value) => !value || value.startsWith('/') || /^https:\/\/.+/i.test(value),
    'URL logo harus kosong, path lokal (/...), atau tautan https:// yang valid.',
  );

const siteSchema = z.object({
  schoolName: z.string().trim().min(2).max(160),
  schoolShortName: z.string().trim().max(80).default('SMP IT Bustanul Ulum'),
  schoolAddress: z.string().trim().max(500).default(''),
  schoolPhone: z.string().trim().max(40).default(''),
  schoolWhatsapp: z.string().trim().max(40).default(''),
  schoolEmail: z.string().trim().email().max(254).or(z.literal('')).default(''),
  website: z.string().trim().max(200).default(''),
  headmasterName: z.string().trim().max(120).default(''),
  schoolLogoUrl: logoUrlSchema,
  schoolVision: z.string().trim().max(2000).default(''),
  schoolMission: z.string().trim().max(4000).default(''),
  publicNotice: z.string().trim().max(2000).default(''),
});
const yearSchema = z.object({ id: z.string().optional(), code: z.string().trim().regex(/^\d{4}\/\d{4}$/), name: z.string().trim().min(3).max(120), quotaTotal: z.number().int().positive().max(100000).nullable(), isActive: z.boolean() });
const waveSchema = z.object({ id: z.string().optional(), code: z.string().trim().min(1).max(30).regex(/^[A-Za-z0-9_-]+$/), name: z.string().trim().min(2).max(100), description: z.string().trim().max(1000).nullable().optional(), startsAt: z.string().datetime().nullable(), endsAt: z.string().datetime().nullable(), quota: z.number().int().positive().max(100000).nullable(), status: z.nativeEnum(WaveStatus), sortOrder: z.number().int().min(0).max(999) });
const requirementSchema = z.object({ id: z.string().optional(), type: z.nativeEnum(DocumentType), label: z.string().trim().min(2).max(120), description: z.string().trim().max(500).nullable().optional(), isRequired: z.boolean(), maxSizeBytes: z.number().int().min(1024).max(5242880), allowedMimeTypes: z.array(z.enum(['image/jpeg','image/png','application/pdf'])).min(1).max(3), sortOrder: z.number().int().min(0).max(999), isActive: z.boolean() });
const announcementSchema = z.object({ id: z.string().optional(), title: z.string().trim().min(3).max(180), content: z.string().trim().min(1).max(10000), isPublished: z.boolean() });
const payloadSchema = z.object({ site: siteSchema, academicYear: yearSchema, waves: z.array(waveSchema).max(30), requirements: z.array(requirementSchema).max(20), announcements: z.array(announcementSchema).max(100) });

function canView(role: string) { return ['SUPER_ADMIN','ADMIN','PANITIA'].includes(role); }

export async function GET(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('USERS', 'VIEW');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !canView(session.user.role)) return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 403 });
  const requestedYearId = request.nextUrl.searchParams.get('academicYearId');
  const [settings, years] = await Promise.all([
    prisma.siteSetting.findMany({ where: { key: { in: ['public.schoolName','public.schoolShortName','public.schoolAddress','public.schoolPhone','public.schoolWhatsapp','public.schoolEmail','public.website','public.headmasterName','public.schoolLogoUrl','public.schoolVision','public.schoolMission','public.publicNotice'] } } }),
    prisma.academicYear.findMany({ orderBy: [{ isActive: 'desc' }, { code: 'desc' }], include: { waves: { orderBy: [{ sortOrder: 'asc' }, { startsAt: 'asc' }] }, documentRequirements: { orderBy: [{ sortOrder: 'asc' }, { type: 'asc' }] }, announcements: { orderBy: { createdAt: 'desc' } } } }),
  ]);
  const siteValues: Record<string,string> = {};
  for (const setting of settings) siteValues[setting.key.replace('public.','')] = typeof setting.value === 'string' ? setting.value : '';
  const selectedYear = (requestedYearId ? years.find((year) => year.id === requestedYearId) : null)
    ?? years.find((year) => year.isActive)
    ?? years[0]
    ?? null;
  return NextResponse.json({
    site: {
      schoolName: siteValues.schoolName ?? 'SMP IT Bustanul Ulum',
      schoolShortName: siteValues.schoolShortName ?? 'SMP IT Bustanul Ulum',
      schoolAddress: siteValues.schoolAddress ?? '',
      schoolPhone: siteValues.schoolPhone ?? '',
      schoolWhatsapp: siteValues.schoolWhatsapp ?? '',
      schoolEmail: siteValues.schoolEmail ?? '',
      website: siteValues.website ?? '',
      headmasterName: siteValues.headmasterName ?? '',
      schoolLogoUrl: siteValues.schoolLogoUrl ?? '',
      schoolVision: siteValues.schoolVision ?? '',
      schoolMission: siteValues.schoolMission ?? '',
      publicNotice: siteValues.publicNotice ?? '',
    },
    academicYears: years.map((year) => Object.fromEntries(Object.entries(year).filter(([key]) => !['waves', 'documentRequirements', 'announcements'].includes(key)))),
    academicYear: selectedYear ? { id: selectedYear.id, code: selectedYear.code, name: selectedYear.name, quotaTotal: selectedYear.quotaTotal, isActive: selectedYear.isActive } : null,
    waves: selectedYear?.waves ?? [],
    requirements: selectedYear?.documentRequirements ?? [],
    announcements: selectedYear?.announcements ?? [],
  }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}

export async function PUT(request: NextRequest) {
  const prisma = await getDb();
  const permissionDenied = await authorizeApiModule('USERS', 'MANAGE');
  if (permissionDenied) return permissionDenied;
  const session = await getCurrentStaff();
  if (!session || !['SUPER_ADMIN','ADMIN'].includes(session.user.role)) return NextResponse.json({ error: 'Hanya administrator yang dapat mengubah konfigurasi.' }, { status: 403 });
  const parsed = payloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Konfigurasi tidak valid.', details: parsed.error.flatten() }, { status: 400 });
  const { site, academicYear, waves, requirements, announcements } = parsed.data;
  if (new Set(waves.map((wave) => wave.code.toLowerCase())).size !== waves.length) return NextResponse.json({ error: 'Kode gelombang tidak boleh duplikat.' }, { status: 400 });
  if (new Set(requirements.map((item) => item.type)).size !== requirements.length) return NextResponse.json({ error: 'Jenis persyaratan dokumen tidak boleh duplikat.' }, { status: 400 });
  for (const wave of waves) if (wave.startsAt && wave.endsAt && new Date(wave.endsAt) <= new Date(wave.startsAt)) return NextResponse.json({ error: `Tanggal akhir gelombang ${wave.name} harus setelah tanggal mulai.` }, { status: 400 });

  const [existingYear, previousActiveYear] = await Promise.all([
    academicYear.id ? prisma.academicYear.findUnique({ where: { id: academicYear.id }, include: { registrations: { select: { id: true }, take: 1 } } }) : null,
    prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true, code: true } }),
  ]);

  if (academicYear.id && !existingYear) return NextResponse.json({ error: 'Tahun pelajaran tidak ditemukan.' }, { status: 404 });
  if (existingYear && existingYear.code !== academicYear.code && existingYear.registrations.length) return NextResponse.json({ error: 'Kode tahun pelajaran tidak dapat diubah setelah memiliki pendaftaran.' }, { status: 409 });
  if (existingYear) {
    const [waveCount, announcementCount] = await Promise.all([
      prisma.registrationWave.count({ where: { id: { in: waves.flatMap((item) => item.id ? [item.id] : []) }, academicYearId: existingYear.id } }),
      prisma.announcement.count({ where: { id: { in: announcements.flatMap((item) => item.id ? [item.id] : []) }, academicYearId: existingYear.id } }),
    ]);
    if (waveCount !== waves.filter((item) => item.id).length || announcementCount !== announcements.filter((item) => item.id).length) return NextResponse.json({ error: 'Terdapat gelombang atau pengumuman yang tidak termasuk tahun pelajaran aktif.' }, { status: 400 });
  }

  // Automatically archive the previous active academic year to Cloudflare R2 before switching years.
  const isSwitchingActiveYear = Boolean(
    academicYear.isActive &&
    previousActiveYear &&
    previousActiveYear.id !== existingYear?.id,
  );

  let autoBackup: {
    attempted: boolean;
    created: boolean;
    previousAcademicYear: string | null;
    key?: string;
    sizeBytes?: number;
    note?: string;
  } = {
    attempted: isSwitchingActiveYear,
    created: false,
    previousAcademicYear: isSwitchingActiveYear ? (previousActiveYear?.code ?? null) : null,
  };

  if (isSwitchingActiveYear && previousActiveYear) {
    try {
      const snapshot = await buildDataSnapshot({
        createdBy: { name: session.user.name, email: session.user.email },
        academicYearId: previousActiveYear.id,
        reason: `AUTO_ROLLOVER_BEFORE_ACTIVATING_${academicYear.code}`,
      });
      const saved = await saveSnapshotToR2({
        snapshot,
        category: 'auto-rollover',
        yearCode: previousActiveYear.code,
      });
      autoBackup = {
        attempted: true,
        created: true,
        previousAcademicYear: previousActiveYear.code,
        key: saved.key,
        sizeBytes: saved.sizeBytes,
      };
      await writeAuditLog({
        actorId: session.user.id,
        action: 'AUTO_BACKUP_ON_YEAR_SWITCH',
        entityType: 'DataBackup',
        entityId: previousActiveYear.id,
        afterData: {
          previousAcademicYear: previousActiveYear.code,
          nextAcademicYear: academicYear.code,
          key: saved.key,
          sizeBytes: saved.sizeBytes,
          registrationCount: snapshot.data.registrations.length,
        },
      });
    } catch {
      autoBackup = {
        attempted: true,
        created: false,
        previousAcademicYear: previousActiveYear.code,
        note: 'Data tahun sebelumnya tetap tersimpan di database. Arsip otomatis ke R2 tidak tersedia pada lingkungan tanpa binding SPMB_STORAGE.',
      };
    }
  }

  try {
    const yearId = await prisma.$transaction(async (tx) => {
      const year = existingYear
        ? await tx.academicYear.update({ where: { id: existingYear.id }, data: { code: academicYear.code, name: academicYear.name, quotaTotal: academicYear.quotaTotal, isActive: academicYear.isActive } })
        : await tx.academicYear.create({ data: { code: academicYear.code, name: academicYear.name, quotaTotal: academicYear.quotaTotal, isActive: academicYear.isActive, registrationFeeAmount: 0, registrationFeeFree: true } });
      if (academicYear.isActive) await tx.academicYear.updateMany({ where: { id: { not: year.id } }, data: { isActive: false } });
      for (const [key, value] of Object.entries(site)) await tx.siteSetting.upsert({ where: { key: `public.${key}` }, create: { key: `public.${key}`, value: value as Prisma.InputJsonValue, description: `Konfigurasi publik: ${key}`, updatedById: session.user.id }, update: { value: value as Prisma.InputJsonValue, updatedById: session.user.id } });
      const waveIds = waves.flatMap((item) => item.id ? [item.id] : []);
      for (const item of waves) {
        const data = { academicYearId: year.id, code: item.code, name: item.name, description: item.description ?? null, startsAt: item.startsAt ? new Date(item.startsAt) : null, endsAt: item.endsAt ? new Date(item.endsAt) : null, quota: item.quota, status: item.status, sortOrder: item.sortOrder };
        if (item.id) await tx.registrationWave.update({ where: { id: item.id }, data });
        else await tx.registrationWave.create({ data });
      }
      // Existing waves omitted from the editor are retained to avoid deleting historical registration references.
      void waveIds;
      for (const item of requirements) {
        const data = { academicYearId: year.id, type: item.type, label: item.label, description: item.description ?? null, isRequired: item.isRequired, maxSizeBytes: item.maxSizeBytes, allowedMimeTypes: item.allowedMimeTypes, sortOrder: item.sortOrder, isActive: item.isActive };
        await tx.documentRequirement.upsert({ where: { academicYearId_type: { academicYearId: year.id, type: item.type } }, create: data, update: data });
      }
      for (const item of announcements) {
        if (item.id) await tx.announcement.update({ where: { id: item.id }, data: { title: item.title, content: item.content, isPublished: item.isPublished, publishedAt: item.isPublished ? new Date() : null } });
        else await tx.announcement.create({ data: { academicYearId: year.id, title: item.title, content: item.content, isPublished: item.isPublished, publishedAt: item.isPublished ? new Date() : null } });
      }
      return year.id;
    });
    await writeAuditLog({ actorId: session.user.id, action: 'SYSTEM_CONFIGURATION_UPDATED', entityType: 'AcademicYear', entityId: yearId, afterData: { academicYearCode: academicYear.code, waveCount: waves.length, requirementCount: requirements.length, announcementCount: announcements.length, schoolName: site.schoolName, autoBackupCreated: autoBackup.created } });
    return NextResponse.json({ ok: true, academicYearId: yearId, autoBackup }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return NextResponse.json({ error: 'Kode tahun pelajaran atau gelombang sudah digunakan.' }, { status: 409 });
    return NextResponse.json({ error: 'Konfigurasi gagal disimpan. Periksa data dan relasi yang sudah digunakan.' }, { status: 500 });
  }
}
