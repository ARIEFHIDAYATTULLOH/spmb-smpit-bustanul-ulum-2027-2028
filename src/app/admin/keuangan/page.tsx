import Link from 'next/link';
import { requireStaff } from '@/lib/auth/authorization';
import { getActiveAcademicYearCode } from '@/lib/academic-year';
import FinanceManager from './finance-manager';

export const dynamic = 'force-dynamic';
export default async function FinancePage() {
  const [user, academicYearCode] = await Promise.all([requireStaff(['SUPER_ADMIN', 'ADMIN', 'PANITIA']), getActiveAcademicYearCode()]);
  const canEdit = ['SUPER_ADMIN', 'ADMIN'].includes(user.role);
  return <main className="min-h-screen bg-[#f3f6f1]"><header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {academicYearCode}</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Master tarif dan diskon</h1></div><div className="flex items-center gap-4"><Link href="/admin/arus-kas" className="text-sm font-semibold text-[#0b5946]">Arus kas →</Link><Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946]">← Dashboard</Link></div></div></header><div className="mx-auto max-w-6xl space-y-5 px-5 py-8"><div className="rounded-2xl bg-[#073d32] p-5 text-white"><h2 className="text-lg font-semibold">Konfigurasi biaya pendidikan</h2><p className="mt-1 text-sm leading-6 text-white/80">Tarif per level pekerjaan orang tua, satu potongan khusus berdasarkan prioritas, dan diskon pelunasan SPP 12 bulan serta bangunan. Biaya pangkal selalu utuh.</p></div><FinanceManager canEdit={canEdit} /></div></main>;
}
