import Link from 'next/link';
import { requireStaff } from '@/lib/auth/authorization';
import { getActiveAcademicYearCode } from '@/lib/academic-year';
import PaymentManager from './payment-manager';

export const dynamic = 'force-dynamic';
export default async function PaymentsPage() {
  const [user, academicYearCode] = await Promise.all([requireStaff(['SUPER_ADMIN', 'ADMIN', 'PANITIA']), getActiveAcademicYearCode()]);
  return <main className="min-h-screen bg-[#f3f6f1]"><header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {academicYearCode}</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Pembayaran, bukti, dan kuitansi</h1></div><Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946]">← Dashboard</Link></div></header><div className="mx-auto max-w-6xl space-y-5 px-5 py-8"><div className="rounded-2xl bg-[#073d32] p-5 text-white"><h2 className="text-lg font-semibold">Pencatatan pembayaran pendidikan</h2><p className="mt-1 text-sm leading-6 text-white/80">Catat pembayaran SPP per bulan, bangunan, dan pangkal. Pembayaran berstatus menunggu sampai diverifikasi administrator. Petugas: {user.name}.</p></div><PaymentManager canVerify={['SUPER_ADMIN', 'ADMIN'].includes(user.role)} /></div></main>;
}
