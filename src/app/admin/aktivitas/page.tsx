import Link from 'next/link';
import { requireStaff } from '@/lib/auth/authorization';
import { getActiveAcademicYearCode } from '@/lib/academic-year';
import AuditReview from './review';

export const dynamic = 'force-dynamic';
export default async function ActivityReviewPage() {
  const [, academicYearCode] = await Promise.all([requireStaff(['SUPER_ADMIN', 'ADMIN']), getActiveAcademicYearCode()]);
  return <main className="min-h-screen bg-[#f3f6f1]">
    <header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {academicYearCode} · AUDIT AKTIVITAS</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Audit aktivitas</h1></div><Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946]">← Dashboard</Link></div></header>
    <div className="mx-auto max-w-7xl space-y-5 px-5 py-8"><section className="rounded-2xl bg-[#073d32] p-5 text-white"><h2 className="text-lg font-semibold">Tinjauan jejak aktivitas petugas</h2><p className="mt-1 text-sm text-white/80">Telusuri perubahan penting berdasarkan tanggal, petugas, tindakan, dan jenis data. Halaman ini hanya-baca.</p></section><AuditReview /></div>
  </main>;
}
