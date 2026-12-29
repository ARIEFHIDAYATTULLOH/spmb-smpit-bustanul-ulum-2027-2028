import type { Metadata } from 'next';
import { AlertCircle, FileCheck2, IdCard, Image as ImageIcon, School, FileText } from 'lucide-react';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { PageIntro, PublicShell } from '@/components/public-site';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Persyaratan Pendaftaran | SPMB SMP IT Bustanul Ulum', description: 'Informasi dokumen dan persyaratan pendaftaran SPMB.' };
const icons = [IdCard,FileCheck2,ImageIcon,School,FileText];
export default async function RequirementsPage() {
  let year = null;
  try {
    const prisma = await getDb();
    year = await prisma.academicYear.findFirst({where:{isActive:true},include:{documentRequirements:{where:{isActive:true},orderBy:{sortOrder:'asc'}}}});
  } catch (error) {
    console.error('[SPMB][Requirements] query failed:', error);
  }
  const docs = year?.documentRequirements ?? [];
  return <PublicShell>
    <PageIntro eyebrow="PERSIAPAN PENDAFTARAN" title="Siapkan data dan dokumen calon murid." description={year?.code ? `Persyaratan dokumen untuk SPMB Tahun Pelajaran ${year.code}.` : 'Persyaratan dokumen pendaftaran SPMB.'} />
    <main className="mx-auto max-w-5xl px-5 py-14">
      <div className="rounded-2xl border border-[#e8dfc4] bg-[#fffaf0] p-5"><div className="flex items-start gap-3"><AlertCircle className="mt-0.5 shrink-0 text-[#9a7c38]" size={20}/><div><h2 className="font-semibold text-[#493d20]">Periksa ketentuan dokumen</h2><p className="mt-1 text-sm leading-6 text-[#756743]">Persyaratan di halaman ini mengikuti konfigurasi aktif sekolah. Jika ada perubahan, gunakan informasi terbaru dari panitia.</p></div></div></div>
      {docs.length ? <section className="mt-8 grid gap-4 sm:grid-cols-2">{docs.map((doc,index)=>{const Icon=icons[index%icons.length];return <article key={doc.id} className="rounded-2xl border border-[#e1e6dd] bg-white p-6"><div className="flex items-center justify-between"><Icon className="text-[#9a7c38]" size={24}/><span className="text-xs font-bold text-[#a18a51]">{String(index+1).padStart(2,'0')}</span></div><h3 className="mt-5 font-semibold text-[#17382f]">{doc.label} {doc.isRequired&&<span className="text-xs font-semibold text-red-700">· Wajib</span>}</h3><p className="mt-2 text-sm leading-6 text-[#718078]">{doc.description||'Dokumen pendukung pendaftaran calon murid.'}</p><p className="mt-3 text-xs text-[#7b877f]">Maks. {(doc.maxSizeBytes/1048576).toLocaleString('id-ID')} MB · {doc.allowedMimeTypes.map(x=>x.split('/')[1].toUpperCase()).join(', ')}</p></article>})}</section> : <div className="mt-8 rounded-2xl border border-dashed border-[#cbd5cc] bg-white p-8 text-center text-sm text-[#68756f]">Persyaratan dokumen belum dipublikasikan oleh panitia.</div>}
      <section className="mt-10 rounded-3xl bg-[#073d32] p-7 text-white sm:p-9"><p className="text-xs font-bold tracking-[.2em] text-[#d8bd76]">BIAYA PENDAFTARAN</p><h2 className="mt-3 text-3xl font-semibold">Gratis · Rp0</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-white/70">Biaya pendaftaran adalah gratis. Informasi biaya pendidikan atau daftar ulang, jika ada, akan disampaikan terpisah melalui informasi resmi sekolah.</p><Link href="/pendaftaran" className="mt-6 inline-flex rounded-full bg-[#d1b36d] px-6 py-3 text-sm font-bold text-[#17372d]">Lanjut ke pendaftaran</Link></section>
    </main>
  </PublicShell>;
}
