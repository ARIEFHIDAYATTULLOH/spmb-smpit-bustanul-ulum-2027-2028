import Link from 'next/link';
import { requireStaff } from '@/lib/auth/authorization';
import ReRegistrationManager from './manager';
export const dynamic = 'force-dynamic';
export default async function AdminDaftarUlangPage() {
  await requireStaff(['SUPER_ADMIN', 'ADMIN', 'PANITIA']);
  return <main className="min-h-screen bg-[#f3f6f1]"><header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">BUILD 08 · DAFTAR ULANG</p><h1 className="mt-1 text-xl font-semibold text-[#17382f]">Manajemen daftar ulang</h1></div><Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946]">← Dashboard</Link></div></header><div className="mx-auto max-w-7xl px-5 py-8"><p className="mb-5 max-w-3xl text-sm leading-6 text-[#68756f]">Kelola konfirmasi calon siswa yang diterima, biaya daftar ulang jika diberlakukan, status pembayaran, dan penyelesaian daftar ulang. Nominal biaya tidak ditentukan otomatis.</p><ReRegistrationManager /></div></main>;
}
