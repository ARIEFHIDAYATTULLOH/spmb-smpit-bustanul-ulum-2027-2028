import Link from 'next/link';
import { requireStaff } from '@/lib/auth/authorization';
import { getActiveAcademicYearCode } from '@/lib/academic-year';
import CashflowDashboard from './cashflow-dashboard';

export const dynamic = 'force-dynamic';
export default async function CashflowPage() {
  const [, academicYearCode] = await Promise.all([requireStaff(['SUPER_ADMIN', 'ADMIN', 'PANITIA']), getActiveAcademicYearCode()]);
  return <main className="min-h-screen bg-[#f3f6f1]"><header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {academicYearCode}</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Arus kas dan pemantauan keuangan</h1></div><Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946]">← Dashboard</Link></div></header><div className="mx-auto max-w-6xl space-y-5 px-5 py-8"><div className="rounded-2xl bg-[#073d32] p-5 text-white"><h2 className="text-lg font-semibold">Ringkasan keuangan berbasis ledger</h2><p className="mt-1 text-sm leading-6 text-white/80">Pemasukan dan koreksi dihitung dari catatan ledger. Pembayaran yang masih menunggu verifikasi tidak dianggap sebagai kas masuk.</p></div><CashflowDashboard /></div></main>;
}
