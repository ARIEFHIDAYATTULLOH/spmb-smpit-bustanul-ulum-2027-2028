import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle2, ClipboardCheck, GraduationCap, HeartHandshake, Megaphone, MessageCircle, SearchCheck, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { buildWhatsappHref, getPublicSchoolSettings, PublicShell } from '@/components/public-site';
import { RegistrationCTA } from '@/components/registration-cta';
import { getActiveAcademicYearCode } from '@/lib/academic-year';

export const dynamic = 'force-dynamic';

const values = [
  { letter: 'R', title: 'Religius', desc: 'Menumbuhkan keimanan, ibadah, dan akhlak mulia.' },
  { letter: 'A', title: 'Amanah', desc: 'Membiasakan tanggung jawab dan kejujuran.' },
  { letter: 'M', title: 'Mandiri', desc: 'Membangun inisiatif dan percaya diri.' },
  { letter: 'A', title: 'Adaptif', desc: 'Siap belajar dan bertumbuh menghadapi perubahan.' },
  { letter: 'H', title: 'Handal', desc: 'Mengembangkan kompetensi dan prestasi.' },
];

export default async function Home() {
  const [academicYearCode, school] = await Promise.all([getActiveAcademicYearCode(), getPublicSchoolSettings()]);
  const waHref = buildWhatsappHref(school.whatsapp || school.phone, school.name);

  return (
    <PublicShell>
      <main className="overflow-hidden">
        {school.publicNotice && (
          <div className="border-b border-[#e8dfc4] bg-[#fffaf0] px-5 py-3 text-center text-xs font-medium text-[#6e5a2c]">
            <span className="inline-flex items-center gap-2">
              <Megaphone size={14} className="shrink-0 text-[#9a7c38]" />
              {school.publicNotice}
            </span>
          </div>
        )}

        <section className="relative isolate bg-[#073d32] text-white">
          <div className="absolute inset-0 -z-10 opacity-25" style={{ backgroundImage: 'radial-gradient(circle at 80% 20%, #c8a85b 0, transparent 28%), radial-gradient(circle at 10% 90%, #4c8b70 0, transparent 35%)' }} />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 md:grid-cols-[1.1fr_.9fr] md:py-24 lg:px-8">
            <div>
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d4b96f]/40 bg-white/5 px-4 py-2 text-xs font-semibold tracking-[.16em] text-[#e4cb8a]"><Sparkles size={14}/> PENERIMAAN MURID BARU</div>
              <p className="mb-3 text-sm font-semibold uppercase tracking-[.28em] text-white/55">Tahun Pelajaran {academicYearCode}</p>
              <h1 className="max-w-2xl text-5xl leading-[1.08] font-semibold tracking-tight sm:text-6xl lg:text-7xl">Tumbuh dalam iman.<br/><span className="text-[#d8bd76]">Unggul dalam</span><br/>masa depan.</h1>
              <p className="mt-7 max-w-xl text-base leading-8 text-white/70">Bersama {school.name}, bangun karakter Islami, kemandirian, dan prestasi untuk melangkah lebih jauh.</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <RegistrationCTA variant="hero" />
                <Link href="/cek-status" className="rounded-full border border-white/25 px-6 py-4 text-sm font-semibold text-white transition hover:bg-white/10">Cek Status</Link>
                {waHref && (
                  <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-[#d8bd76]/40 bg-white/5 px-5 py-4 text-sm font-semibold text-[#e4cb8a] transition hover:bg-white/10">
                    <MessageCircle size={16} /> Tanya Panitia
                  </a>
                )}
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/60"><span className="inline-flex items-center gap-2"><ShieldCheck size={16} className="text-[#d8bd76]"/> Pendaftaran gratis</span><span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-[#d8bd76]"/> Proses online</span></div>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-5 rounded-[2.5rem] border border-[#d5b96e]/20"/>
              <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-br from-[#145c49] to-[#062c25] p-7 shadow-2xl shadow-black/30">
                <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full border border-[#d8bd76]/20"/>
                <div className="relative flex aspect-[4/5] flex-col justify-between rounded-[1.4rem] border border-[#d5b96e]/30 bg-white/[0.04] p-7">
                  <div className="flex items-center justify-between"><span className="text-[10px] tracking-[.25em] text-[#e4cb8a]">SPMB • {academicYearCode}</span><BookOpen size={20} className="text-[#d8bd76]"/></div>
                  <div className="text-center">
                    <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-[#d8bd76]/50 bg-[#d8bd76]/10">
                      {school.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={school.logoUrl} alt={`Logo ${school.name}`} className="h-full w-full object-contain p-2.5" />
                      ) : (
                        <GraduationCap size={48} className="text-[#e3ca89]"/>
                      )}
                    </div>
                    <p className="text-xs tracking-[.35em] text-white/55">SMP ISLAM TERPADU</p>
                    <h2 className="mt-3 text-3xl font-semibold leading-tight">Bustanul<br/>Ulum</h2>
                    <div className="mx-auto mt-5 h-px w-16 bg-[#d8bd76]"/>
                    <p className="mt-5 text-xs leading-6 text-white/65">Membentuk generasi berakhlak,<br/>berilmu, dan berdaya.</p>
                  </div>
                  <div className="flex items-center justify-between text-[10px] tracking-[.2em] text-white/45"><span>{(school.address || 'TERBANGGI BESAR').toUpperCase().slice(0, 24)}</span><span className="text-[#d8bd76]">RAMAH</span></div>
                </div>
              </div>
            </div>
          </div>
          <div className="h-1.5 bg-gradient-to-r from-[#0a493a] via-[#d1b36d] to-[#0a493a]"/>
        </section>

        <section className="mx-auto max-w-7xl px-5 pt-10 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <Link href="/cek-status" className="flex items-start gap-4 rounded-2xl border border-[#e1e6dd] bg-white p-5 transition hover:border-[#0b5946] hover:shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf0e9] text-[#0b5946]"><SearchCheck size={20} /></span>
              <div><h2 className="font-semibold text-[#17382f]">Cek Status &amp; Revisi Berkas</h2><p className="mt-1 text-xs leading-5 text-[#68756f]">Pantau verifikasi, lengkapi berkas, dan unduh bukti pendaftaran PDF.</p></div>
            </Link>
            <Link href="/hasil-seleksi" className="flex items-start gap-4 rounded-2xl border border-[#e1e6dd] bg-white p-5 transition hover:border-[#0b5946] hover:shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf0e9] text-[#0b5946]"><ClipboardCheck size={20} /></span>
              <div><h2 className="font-semibold text-[#17382f]">Hasil Seleksi</h2><p className="mt-1 text-xs leading-5 text-[#68756f]">Periksa pengumuman kelulusan resmi menggunakan nomor pendaftaran dan NISN.</p></div>
            </Link>
            <Link href="/daftar-ulang" className="flex items-start gap-4 rounded-2xl border border-[#e1e6dd] bg-white p-5 transition hover:border-[#0b5946] hover:shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf0e9] text-[#0b5946]"><UserCheck size={20} /></span>
              <div><h2 className="font-semibold text-[#17382f]">Daftar Ulang</h2><p className="mt-1 text-xs leading-5 text-[#68756f]">Konfirmasi penerimaan dan pantau status daftar ulang calon murid diterima.</p></div>
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
          <div className="grid gap-8 md:grid-cols-[.8fr_1.2fr] md:items-end">
            <div><p className="text-xs font-bold tracking-[.24em] text-[#9a7c38]">SELAMAT DATANG</p><h2 className="mt-4 text-3xl leading-tight font-semibold text-[#17382f] sm:text-4xl">Tempat karakter dan potensi bertumbuh.</h2></div>
            <p className="max-w-2xl text-sm leading-8 text-[#68756f]">{school.name} menghadirkan lingkungan pendidikan yang menguatkan nilai keislaman, membangun karakter, dan mendorong peserta didik mengembangkan potensi terbaiknya.</p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/profil" className="inline-flex items-center gap-2 text-sm font-bold text-[#0b5946] hover:underline">Selengkapnya tentang sekolah <ArrowRight size={16}/></Link></div>
        </section>

        <section className="bg-[#edf0e9] py-16">
          <div className="mx-auto max-w-7xl px-5 lg:px-8">
            <div className="mb-9 max-w-2xl"><p className="text-xs font-bold tracking-[.24em] text-[#9a7c38]">NILAI YANG KAMI HIDUPI</p><h2 className="mt-3 text-3xl font-semibold text-[#17382f] sm:text-4xl">Pendidikan dengan nilai RAMAH.</h2><p className="mt-4 text-sm leading-7 text-[#68756f]">Lima nilai yang menjadi arah pembentukan karakter peserta didik.</p></div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{values.map((v)=><article key={v.title} className="rounded-2xl border border-[#dce2d8] bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg"><div className="mb-6 flex h-11 w-11 items-center justify-center rounded-xl bg-[#073d32] text-lg font-bold text-[#d8bd76]">{v.letter}</div><h3 className="font-bold text-[#17382f]">{v.title}</h3><p className="mt-2 text-xs leading-6 text-[#718078]">{v.desc}</p></article>)}</div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
          <div className="mb-9 text-center"><p className="text-xs font-bold tracking-[.24em] text-[#9a7c38]">MULAI LANGKAHMU</p><h2 className="mt-3 text-3xl font-semibold text-[#17382f]">Alur pendaftaran</h2></div>
          <div className="grid gap-4 md:grid-cols-3">{[{n:'01',t:'Isi formulir',d:'Lengkapi data calon murid dan orang tua/wali.'},{n:'02',t:'Verifikasi berkas',d:'Panitia memeriksa data dan dokumen pendaftaran.'},{n:'03',t:'Ikuti seleksi',d:'Ikuti tahapan seleksi dan pantau informasi resmi.'}].map((x)=><div key={x.n} className="flex gap-5 rounded-2xl border border-[#e2e6de] bg-white p-6"><span className="text-3xl font-light text-[#b49a58]">{x.n}</span><div><h3 className="font-bold text-[#17382f]">{x.t}</h3><p className="mt-2 text-sm leading-6 text-[#718078]">{x.d}</p></div></div>)}</div>
        </section>

        <section className="px-5 pb-16">
          <div className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#073d32] px-7 py-12 text-center text-white md:px-16">
            <HeartHandshake className="mx-auto mb-5 text-[#d8bd76]" size={34}/>
            <p className="text-xs font-bold tracking-[.24em] text-[#d8bd76]">SPMB {school.shortName.toUpperCase()}</p>
            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-semibold sm:text-4xl">Langkah besar dimulai dari sini.</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-white/65">Persiapkan masa depan bersama lingkungan belajar yang membangun iman, ilmu, dan karakter.</p>
            <RegistrationCTA variant="banner" />
          </div>
        </section>
      </main>
    </PublicShell>
  );
}
