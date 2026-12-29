import Link from 'next/link';
import { getDb } from '@/lib/db';
import { requireStaff } from '@/lib/auth/authorization';
import ResultActions from './actions';

export const dynamic = 'force-dynamic';

export default async function HasilSeleksiAdminPage({ searchParams }: { searchParams: Promise<{ yearId?: string }> }) {
  const prisma = await getDb();
  const user = await requireStaff(['SUPER_ADMIN', 'ADMIN']);
  const params = await searchParams;
  const years = await prisma.academicYear.findMany({ orderBy: [{ isActive: 'desc' }, { code: 'desc' }], select: { id: true, code: true, isActive: true } });
  const year = (params.yearId ? years.find((item) => item.id === params.yearId) : null) ?? years.find((item) => item.isActive) ?? years[0] ?? null;
  if (!year) return <main className="min-h-screen bg-[#f3f6f1] p-8"><div className="mx-auto max-w-5xl rounded-2xl bg-white p-6"><h1 className="font-semibold">Hasil seleksi</h1><p className="mt-2 text-sm text-slate-600">Tahun pelajaran aktif belum dikonfigurasi.</p></div></main>;

  const [components, registrations, published] = await Promise.all([
    prisma.selectionComponent.findMany({ where: { academicYearId: year.id, isActive: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.registration.findMany({ where: { academicYearId: year.id, status: { in: ['VERIFIED', 'IN_SELECTION', 'ACCEPTED', 'WAITLISTED', 'REJECTED'] } }, orderBy: { submittedAt: 'asc' }, take: 500, include: { applicant: { select: { fullName: true, nisn: true } }, wave: { select: { name: true } }, selectionScores: { select: { componentId: true, score: true } }, selectionResult: { select: { status: true, finalScore: true } } } }),
    prisma.announcement.count({ where: { academicYearId: year.id, isPublished: true } }),
  ]);
  const activeRequired = components.filter((item) => item.isRequired);
  const candidates = registrations.map((registration) => {
    const scores = new Map(registration.selectionScores.map((item) => [item.componentId, item.score]));
    const complete = activeRequired.every((item) => scores.get(item.id) !== null && scores.get(item.id) !== undefined);
    return { id: registration.id, registrationNumber: registration.registrationNumber, name: registration.applicant.fullName, nisn: registration.applicant.nisn, wave: registration.wave.name, score: registration.selectionResult?.finalScore?.toString() ?? null, complete, result: registration.selectionResult?.status ?? null };
  });

  return <main className="min-h-screen bg-[#f3f6f1]">
    <header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {year.code} · HASIL SELEKSI{year.isActive ? '' : ' · ARSIP'}</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Penetapan hasil dan pengumuman</h1></div>
      <div className="flex flex-wrap items-center gap-3">
        {years.length > 1 && (
          <form action="/admin/hasil-seleksi" className="flex items-center gap-2">
            <select name="yearId" defaultValue={year.id} aria-label="Pilih tahun pelajaran" className="rounded-xl border border-[#dce4dc] px-3 py-2 text-xs font-medium text-[#17382f]">
              {years.map((item) => <option key={item.id} value={item.id}>{item.code}{item.isActive ? ' (Aktif)' : ''}</option>)}
            </select>
            <button className="rounded-xl bg-[#073d32] px-3 py-2 text-xs font-semibold text-white">Tampilkan</button>
          </form>
        )}
        <Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946]">← Dashboard</Link>
      </div>
    </div></header>
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-8">
      <section className="grid gap-3 sm:grid-cols-3"><div className="rounded-2xl bg-[#073d32] p-5 text-white"><p className="text-xs text-white/70">Tahun pelajaran</p><p className="mt-2 text-2xl font-semibold">{year.code}</p></div><div className="rounded-2xl border border-[#e1e7de] bg-white p-5"><p className="text-xs text-[#68756f]">Calon siswa dalam daftar hasil</p><p className="mt-2 text-3xl font-semibold text-[#17382f]">{candidates.length}</p></div><div className="rounded-2xl border border-[#e1e7de] bg-white p-5"><p className="text-xs text-[#68756f]">Pengumuman terbit</p><p className="mt-2 text-3xl font-semibold text-[#17382f]">{published}</p></div></section>
      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5"><h2 className="text-lg font-semibold text-[#17382f]">Alur penetapan</h2><ol className="mt-3 list-inside list-decimal space-y-1 text-sm leading-6 text-[#68756f]"><li>Pastikan enam komponen, bobot, dan nilai telah dikonfigurasi sesuai keputusan sekolah.</li><li>Nilai seluruh komponen wajib untuk setiap calon siswa.</li><li>Administrator menetapkan diterima, cadangan, atau tidak diterima.</li><li>Terbitkan pengumuman agar hasil dapat diperiksa calon siswa.</li></ol><p className="mt-3 text-xs text-[#8a6a2d]">Nilai akhir dihitung dengan bobot hanya jika seluruh komponen aktif memiliki bobot dan totalnya 100%. Jika bobot belum ditetapkan, nilai akhir tidak ditampilkan. Keputusan tetap merupakan tindakan manual administrator.</p></section>
      <ResultActions candidates={candidates} canPublish={['SUPER_ADMIN', 'ADMIN'].includes(user.role) && year.isActive} academicYearCode={year.code} />
    </div>
  </main>;
}
