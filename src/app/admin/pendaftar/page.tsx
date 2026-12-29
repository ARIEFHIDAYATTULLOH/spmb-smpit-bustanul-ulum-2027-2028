import Link from 'next/link';
import { DocumentStatus, RegistrationStatus } from '@prisma/client';
import { getDb } from '@/lib/db';
import { requireStaff } from '@/lib/auth/authorization';
import { getFallbackAcademicYearCode } from '@/lib/academic-year';

export const dynamic = 'force-dynamic';
const statusLabels: Record<RegistrationStatus, string> = {
  DRAFT: 'Draft', SUBMITTED: 'Terkirim', UNDER_REVIEW: 'Sedang diperiksa', NEEDS_REVISION: 'Perlu perbaikan', VERIFIED: 'Terverifikasi', IN_SELECTION: 'Tahap seleksi', ACCEPTED: 'Diterima', WAITLISTED: 'Cadangan', REJECTED: 'Tidak diterima', RE_REGISTERED: 'Daftar ulang', WITHDRAWN: 'Mengundurkan diri',
};
const statusTone: Record<RegistrationStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700', SUBMITTED: 'bg-blue-50 text-blue-700', UNDER_REVIEW: 'bg-amber-50 text-amber-700', NEEDS_REVISION: 'bg-orange-50 text-orange-700', VERIFIED: 'bg-emerald-50 text-emerald-700', IN_SELECTION: 'bg-violet-50 text-violet-700', ACCEPTED: 'bg-emerald-100 text-emerald-800', WAITLISTED: 'bg-indigo-50 text-indigo-700', REJECTED: 'bg-red-50 text-red-700', RE_REGISTERED: 'bg-teal-50 text-teal-700', WITHDRAWN: 'bg-slate-100 text-slate-600',
};


export default async function ApplicantsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string; yearId?: string }> }) {
  const prisma = await getDb();
  await requireStaff(['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR']);
  const params = await searchParams;
  const years = await prisma.academicYear.findMany({ orderBy: [{ isActive: 'desc' }, { code: 'desc' }], select: { id: true, code: true, isActive: true } });
  const activeYear = years.find((item) => item.isActive) ?? years[0] ?? null;
  const selectedYearId = params.yearId === 'ALL' ? undefined : (params.yearId || activeYear?.id || undefined);
  const selectedYearCode = selectedYearId ? (years.find((item) => item.id === selectedYearId)?.code ?? activeYear?.code ?? getFallbackAcademicYearCode()) : 'Semua Tahun';
  const q = (params.q ?? '').trim().slice(0, 100);
  const status = Object.values(RegistrationStatus).includes(params.status as RegistrationStatus) ? params.status as RegistrationStatus : undefined;
  const page = Math.max(1, Math.min(1000, Number(params.page ?? 1) || 1));
  const pageSize = 20;
  const baseWhere = selectedYearId ? { academicYearId: selectedYearId } : {};
  const where = {
    ...baseWhere,
    ...(status ? { status } : {}),
    ...(q ? { OR: [
      { registrationNumber: { contains: q, mode: 'insensitive' as const } },
      { applicant: { fullName: { contains: q, mode: 'insensitive' as const } } },
      { applicant: { nik: { contains: q } } },
      { applicant: { nisn: { contains: q } } },
    ] } : {}),
  };
  const [registrations, total, statusCounts] = await Promise.all([
    prisma.registration.findMany({ where, orderBy: { submittedAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize,
      include: { applicant: { select: { fullName: true, nik: true, nisn: true, phone: true } }, wave: { select: { name: true } }, documents: { select: { status: true } } } }),
    prisma.registration.count({ where }),
    prisma.registration.groupBy({ by: ['status'], where: baseWhere, _count: { _all: true } }),
  ]);
  const counts = new Map(statusCounts.map((item) => [item.status, item._count._all]));
  const pendingDocs = registrations.reduce((sum, item) => sum + item.documents.filter((doc) => doc.status === DocumentStatus.PENDING).length, 0);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const queryString = (nextPage: number) => `?${new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}), ...(params.yearId ? { yearId: params.yearId } : {}), page: String(nextPage) }).toString()}`;

  return <main className="min-h-screen bg-[#f3f6f1]">
    <header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
      <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {selectedYearCode}</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Manajemen Pendaftar</h1></div>
      <Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946] hover:underline">← Dashboard</Link>
    </div></header>
    <div className="mx-auto max-w-7xl px-5 py-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[['Total hasil', total], ['Terkirim', counts.get('SUBMITTED') ?? 0], ['Perlu perbaikan', counts.get('NEEDS_REVISION') ?? 0], ['Terverifikasi', counts.get('VERIFIED') ?? 0]].map(([label, value]) => <div key={String(label)} className="rounded-2xl border border-[#e1e7de] bg-white p-5"><p className="text-sm text-[#68756f]">{label}</p><p className="mt-2 text-2xl font-semibold text-[#17382f]">{value}</p></div>)}
      </div>
      <section className="mt-6 rounded-2xl border border-[#e1e7de] bg-white p-5">
        <form className="grid gap-3 md:grid-cols-[1fr_200px_200px_auto]" action="/admin/pendaftar">
          <input name="q" defaultValue={q} placeholder="Cari nama, nomor pendaftaran, NIK, atau NISN" className="w-full rounded-xl border border-[#dce4dc] px-4 py-3 text-sm outline-none focus:border-[#0b5946]" />
          <select name="yearId" defaultValue={params.yearId ?? activeYear?.id ?? 'ALL'} className="rounded-xl border border-[#dce4dc] px-4 py-3 text-sm outline-none focus:border-[#0b5946]"><option value="ALL">Semua tahun ajaran</option>{years.map((item) => <option key={item.id} value={item.id}>{item.code}{item.isActive ? ' (Aktif)' : ''}</option>)}</select>
          <select name="status" defaultValue={status ?? ''} className="rounded-xl border border-[#dce4dc] px-4 py-3 text-sm outline-none focus:border-[#0b5946]"><option value="">Semua status</option>{Object.values(RegistrationStatus).map((key) => <option key={key} value={key}>{statusLabels[key]}</option>)}</select>
          <button className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Terapkan filter</button>
        </form>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#68756f]"><span>{total} pendaftar ditemukan · {pendingDocs} dokumen menunggu pada halaman ini</span><span>Halaman {page} dari {pages}</span></div>
        <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead><tr className="border-b border-[#e8ece6] text-xs uppercase tracking-wide text-[#7a877f]"><th className="px-3 py-3">Calon siswa</th><th className="px-3 py-3">Nomor pendaftaran</th><th className="px-3 py-3">Gelombang</th><th className="px-3 py-3">Dokumen</th><th className="px-3 py-3">Status</th><th className="px-3 py-3"></th></tr></thead><tbody>
          {registrations.map((item) => { const approved = item.documents.filter((doc) => doc.status === DocumentStatus.APPROVED).length; const pending = item.documents.filter((doc) => doc.status === DocumentStatus.PENDING).length; return <tr key={item.id} className="border-b border-[#edf0eb] last:border-0"><td className="px-3 py-4"><p className="font-semibold text-[#17382f]">{item.applicant.fullName}</p><p className="mt-1 text-xs text-[#7a877f]">{item.applicant.phone || 'Nomor telepon belum diisi'}</p></td><td className="px-3 py-4 font-mono text-xs text-[#40534a]">{item.registrationNumber}</td><td className="px-3 py-4 text-[#526158]">{item.wave.name}</td><td className="px-3 py-4"><span className="text-emerald-700">{approved} disetujui</span><span className="text-[#8a958e]"> · </span><span className="text-amber-700">{pending} menunggu</span></td><td className="px-3 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone[item.status]}`}>{statusLabels[item.status]}</span></td><td className="px-3 py-4 text-right"><Link href={`/admin/pendaftar/${encodeURIComponent(item.registrationNumber)}`} className="font-semibold text-[#0b5946] hover:underline">Periksa →</Link></td></tr>; })}
          {registrations.length === 0 && <tr><td colSpan={6} className="px-3 py-12 text-center text-sm text-[#7a877f]">Belum ada pendaftar yang sesuai dengan filter.</td></tr>}
        </tbody></table></div>
        <div className="mt-5 flex justify-between"><Link aria-disabled={page <= 1} className={`rounded-lg border px-4 py-2 text-sm ${page <= 1 ? 'pointer-events-none opacity-40' : 'hover:bg-[#f5f7f3]'}`} href={queryString(page - 1)}>← Sebelumnya</Link><Link aria-disabled={page >= pages} className={`rounded-lg border px-4 py-2 text-sm ${page >= pages ? 'pointer-events-none opacity-40' : 'hover:bg-[#f5f7f3]'}`} href={queryString(page + 1)}>Berikutnya →</Link></div>
      </section>
    </div>
  </main>;
}
