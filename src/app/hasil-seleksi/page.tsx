import type { Metadata } from 'next';
import { PublicShell, PageIntro } from '@/components/public-site';
import ResultLookup from './lookup';
export const metadata: Metadata = { title: 'Cek Hasil Seleksi | SPMB SMP IT Bustanul Ulum', description: 'Periksa hasil seleksi SPMB SMP IT Bustanul Ulum tahun pelajaran 2027/2028.' };
export default function PublicResultPage() {
  return <PublicShell><PageIntro eyebrow="HASIL SELEKSI" title="Cek hasil seleksi." description="Periksa hasil seleksi calon murid baru melalui nomor pendaftaran dan NISN." /><main className="mx-auto max-w-5xl px-5 py-12"><ResultLookup /><p className="mx-auto mt-6 max-w-xl text-center text-xs leading-5 text-[#89938c]">Jika data tidak ditemukan, pastikan nomor pendaftaran dan NISN sudah benar. Hasil hanya tersedia setelah panitia menerbitkan pengumuman resmi.</p></main></PublicShell>;
}
