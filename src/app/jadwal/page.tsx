import type { Metadata } from 'next';
import { CalendarDays, Clock3, Info } from 'lucide-react';
import { getDb } from '@/lib/db';
import { PageIntro, PublicShell } from '@/components/public-site';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Jadwal SPMB | SMP IT Bustanul Ulum', description: 'Informasi jadwal dan gelombang penerimaan murid baru.' };
const statusLabel: Record<string,string> = { DRAFT:'Draf', SCHEDULED:'Dijadwalkan', OPEN:'Dibuka', CLOSED:'Ditutup', ARCHIVED:'Diarsipkan' };
const dateLabel = (value:Date|null) => value ? value.toLocaleString('id-ID',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB' : 'Belum ditetapkan';
export default async function SchedulePage() {
  let year = null;
  try {
    const prisma = await getDb();
    year = await prisma.academicYear.findFirst({ where:{isActive:true}, include:{waves:{where:{status:{not:'ARCHIVED'}},orderBy:[{sortOrder:'asc'},{startsAt:'asc'}]}} });
  } catch (error) {
    console.error('[SPMB][Schedule] query failed:', error);
  }
  return <PublicShell>
    <PageIntro eyebrow="WAKTU PENDAFTARAN" title={`Jadwal SPMB${year?.code ? ` ${year.code}` : ''}.`} description="Jadwal dan gelombang pendaftaran mengikuti konfigurasi resmi yang ditetapkan administrator sekolah." />
    <main className="mx-auto max-w-5xl px-5 py-14">
      <div className="rounded-3xl border border-[#e1e6dd] bg-white p-7 sm:p-10">
        <div className="flex items-center gap-3"><CalendarDays className="text-[#9a7c38]" size={25}/><h2 className="text-2xl font-semibold text-[#17382f]">Gelombang pendaftaran</h2></div>
        {year?.waves.length ? <div className="mt-7 space-y-4">{year.waves.map((wave)=> <article key={wave.id} className="rounded-2xl bg-[#f3f6f1] p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold text-[#17382f]">{wave.name}</h3><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#52635a]">{statusLabel[wave.status] ?? wave.status}</span></div>{wave.description&&<p className="mt-2 text-sm leading-6 text-[#68756f]">{wave.description}</p>}<div className="mt-4 grid gap-3 text-sm sm:grid-cols-3"><div><p className="text-xs text-[#7b877f]">Mulai</p><p className="mt-1 font-medium text-[#17382f]">{dateLabel(wave.startsAt)}</p></div><div><p className="text-xs text-[#7b877f]">Akhir</p><p className="mt-1 font-medium text-[#17382f]">{dateLabel(wave.endsAt)}</p></div><div><p className="text-xs text-[#7b877f]">Kuota</p><p className="mt-1 font-medium text-[#17382f]">{wave.quota===null?'Tidak dibatasi khusus':wave.quota.toLocaleString('id-ID')} murid</p></div></div></article>)}</div> : <p className="mt-5 text-sm leading-7 text-[#68756f]">Gelombang pendaftaran belum ditetapkan. Informasi resmi akan ditampilkan setelah panitia menyimpan konfigurasi.</p>}
        <div className="mt-8 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl border border-[#e1e6dd] p-5"><Clock3 className="text-[#9a7c38]" size={22}/><p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#758078]">Kuota tahun pelajaran</p><p className="mt-2 font-semibold text-[#17382f]">{year?.quotaTotal ? `${year.quotaTotal.toLocaleString('id-ID')} murid` : 'Belum ditetapkan'}</p></div><div className="rounded-2xl border border-[#e1e6dd] p-5"><CalendarDays className="text-[#9a7c38]" size={22}/><p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#758078]">Tahun pelajaran</p><p className="mt-2 font-semibold text-[#17382f]">{year?.name ?? 'Belum dikonfigurasi'}</p></div></div>
      </div>
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#e8dfc4] bg-[#fffaf0] p-5"><Info className="mt-0.5 shrink-0 text-[#9a7c38]" size={20}/><p className="text-sm leading-6 text-[#756743]">Tanggal, kuota, dan status yang tampil merupakan data konfigurasi. Pastikan administrator telah memverifikasi keputusan resmi sekolah sebelum membuka pendaftaran.</p></div>
    </main>
  </PublicShell>;
}
