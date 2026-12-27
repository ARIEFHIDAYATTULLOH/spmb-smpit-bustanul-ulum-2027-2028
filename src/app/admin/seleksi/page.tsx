import Link from 'next/link';
import { RegistrationStatus } from '@prisma/client';
import { getDb } from '@/lib/db';
import { requireStaff } from '@/lib/auth/authorization';
import { selectionCategories } from '@/lib/selection/constants';
import ConfigureSelection from './configure-selection';

export const dynamic = 'force-dynamic';
const statuses: RegistrationStatus[] = ['VERIFIED', 'IN_SELECTION'];

export default async function SelectionPage({ searchParams }: { searchParams: Promise<{ yearId?: string }> }) {
  const prisma = await getDb();
  const user = await requireStaff(['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR']);
  const params = await searchParams;
  const years = await prisma.academicYear.findMany({ orderBy: [{ isActive: 'desc' }, { code: 'desc' }], select: { id: true, code: true, isActive: true } });
  const year = (params.yearId ? years.find((item) => item.id === params.yearId) : null) ?? years.find((item) => item.isActive) ?? years[0] ?? null;
  if (!year) return <main className="min-h-screen bg-[#f3f6f1] p-8"><div className="mx-auto max-w-5xl rounded-2xl bg-white p-6"><h1 className="text-xl font-semibold">Modul seleksi</h1><p className="mt-2 text-sm text-slate-600">Tahun pelajaran aktif belum dikonfigurasi.</p><Link href="/admin/dashboard" className="mt-4 inline-block text-sm text-emerald-800">Kembali ke dashboard</Link></div></main>;

  await prisma.selectionComponent.createMany({ data: selectionCategories.map((item, index) => ({ academicYearId: year.id, category: item.category, name: item.name, description: item.description, maxScore: 100, weight: null, isRequired: true, isActive: true, sortOrder: index })), skipDuplicates: true });
  const [components, registrations, counts] = await Promise.all([
    prisma.selectionComponent.findMany({ where: { academicYearId: year.id }, orderBy: { sortOrder: 'asc' } }),
    prisma.registration.findMany({ where: { academicYearId: year.id, status: { in: statuses } }, orderBy: { submittedAt: 'asc' }, take: 100, include: { applicant: { select: { fullName: true, nisn: true } }, wave: { select: { name: true } }, selectionScores: { select: { id: true, componentId: true, score: true } } } }),
    prisma.registration.groupBy({ by: ['status'], where: { academicYearId: year.id }, _count: { _all: true } }),
  ]);
  const countMap = new Map(counts.map((item) => [item.status, item._count._all]));

  return <main className="min-h-screen bg-[#f3f6f1]">
    <header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {year.code}{year.isActive ? '' : ' · ARSIP'}</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Modul seleksi dan penilaian</h1></div>
      <div className="flex flex-wrap items-center gap-3">
        {years.length > 1 && (
          <form action="/admin/seleksi" className="flex items-center gap-2">
            <select name="yearId" defaultValue={year.id} aria-label="Pilih tahun pelajaran" className="rounded-xl border border-[#dce4dc] px-3 py-2 text-xs font-medium text-[#17382f]">
              {years.map((item) => <option key={item.id} value={item.id}>{item.code}{item.isActive ? ' (Aktif)' : ''}</option>)}
            </select>
            <button className="rounded-xl bg-[#073d32] px-3 py-2 text-xs font-semibold text-white">Tampilkan</button>
          </form>
        )}
        <Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946]">← Dashboard</Link>
      </div>
    </div></header>
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-8">
      <section className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-[#073d32] p-5 text-white"><p className="text-xs text-white/70">Siap mengikuti seleksi</p><p className="mt-2 text-3xl font-semibold">{(countMap.get('VERIFIED') || 0) + (countMap.get('IN_SELECTION') || 0)}</p></div><div className="rounded-2xl border border-[#e1e7de] bg-white p-5"><p className="text-xs text-[#68756f]">Sudah masuk penilaian</p><p className="mt-2 text-3xl font-semibold text-[#17382f]">{countMap.get('IN_SELECTION') || 0}</p></div><div className="rounded-2xl border border-[#e1e7de] bg-white p-5"><p className="text-xs text-[#68756f]">Kategori penilaian</p><p className="mt-2 text-3xl font-semibold text-[#17382f]">{components.filter((item) => item.isActive).length}/6</p></div></section>
      <ConfigureSelection initialComponents={components.map((item) => ({ ...item, maxScore: item.maxScore.toString(), weight: item.weight?.toString() ?? null }))} canEdit={['SUPER_ADMIN', 'ADMIN'].includes(user.role) && year.isActive} />
      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5 sm:p-6"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#a1843e]">Daftar calon siswa</p><h2 className="mt-1 text-lg font-semibold text-[#17382f]">Pendaftar yang siap dinilai</h2><p className="mt-1 text-sm text-[#68756f]">Hanya pendaftar berstatus terverifikasi atau sedang dalam seleksi pada TA {year.code}.</p></div><Link href={`/admin/pendaftar?yearId=${encodeURIComponent(year.id)}`} className="text-sm font-semibold text-[#0b5946] hover:underline">Semua pendaftar →</Link></div>
      <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b border-[#e5ebe3] text-xs text-[#7a877f]"><th className="pb-3 pr-4">Nomor pendaftaran</th><th className="pb-3 pr-4">Nama calon siswa</th><th className="pb-3 pr-4">Gelombang</th><th className="pb-3 pr-4">Nilai masuk</th><th className="pb-3 pr-4">Status</th><th className="pb-3">Aksi</th></tr></thead><tbody>{registrations.map((item) => <tr key={item.id} className="border-b border-[#edf1eb]"><td className="py-4 pr-4 font-medium text-[#17382f]">{item.registrationNumber}</td><td className="py-4 pr-4">{item.applicant.fullName}<span className="block text-xs text-[#89938c]">NISN: {item.applicant.nisn || 'Belum ada'}</span></td><td className="py-4 pr-4">{item.wave.name}</td><td className="py-4 pr-4">{item.selectionScores.filter((score) => score.score !== null).length}/{components.filter((component) => component.isActive && component.isRequired).length} komponen</td><td className="py-4 pr-4"><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">{item.status === 'VERIFIED' ? 'Terverifikasi' : 'Dalam seleksi'}</span></td><td className="py-4"><Link href={`/admin/seleksi/${encodeURIComponent(item.registrationNumber)}`} className="font-semibold text-[#0b5946] hover:underline">Input nilai →</Link></td></tr>)}{registrations.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-sm text-[#7a877f]">Belum ada calon siswa yang siap mengikuti seleksi.</td></tr>}</tbody></table></div>
      </section><p className="text-xs leading-5 text-[#7a877f]">Daftar ditampilkan maksimal 100 pendaftar pertama. Perhitungan nilai akhir, peringkat, dan penetapan kelulusan mengikuti bobot serta keputusan resmi sekolah.</p></div>
  </main>;
}
