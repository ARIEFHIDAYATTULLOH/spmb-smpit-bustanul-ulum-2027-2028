import Link from 'next/link';
import ReRegistrationLookup from './lookup';
import { getActiveAcademicYearCode } from '@/lib/academic-year';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Daftar Ulang · SPMB SMP IT Bustanul Ulum' };
export default async function DaftarUlangPage() {
  const academicYearCode = await getActiveAcademicYearCode();
  return <main className="min-h-screen bg-[#f3f6f1]"><header className="border-b border-[#e1e7de] bg-white"><div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4"><Link href="/" className="font-semibold text-[#17382f]">SMP IT Bustanul Ulum</Link><Link href="/hasil-seleksi" className="text-sm font-semibold text-[#0b5946]">Cek hasil seleksi</Link></div></header><div className="mx-auto max-w-3xl px-5 py-12"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {academicYearCode}</p><h1 className="mt-2 text-3xl font-semibold text-[#17382f]">Konfirmasi daftar ulang</h1><p className="mt-3 text-sm leading-6 text-[#68756f]">Gunakan nomor pendaftaran dan kode akses yang diberikan setelah pendaftaran. Halaman ini hanya dapat digunakan oleh calon siswa dengan hasil seleksi diterima yang telah diumumkan.</p><div className="mt-7"><ReRegistrationLookup /></div><p className="mt-6 text-xs leading-5 text-[#7b877f]">Jangan membagikan kode akses kepada orang lain. Jika kode hilang atau kedaluwarsa, hubungi panitia SPMB melalui kontak resmi sekolah.</p></div></main>;
}
