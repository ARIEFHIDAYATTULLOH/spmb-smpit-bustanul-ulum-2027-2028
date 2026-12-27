import type { Metadata } from 'next';
import { BookOpen, Heart, ShieldCheck, Target } from 'lucide-react';
import { getPublicSchoolSettings, PageIntro, PublicShell } from '@/components/public-site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Profil Sekolah | SPMB SMP IT Bustanul Ulum',
  description: 'Profil, visi, misi, dan nilai pendidikan SMP IT Bustanul Ulum.',
};

const values = [
  { letter: 'R', title: 'Religius', description: 'Menumbuhkan keimanan, membiasakan ibadah, dan membangun akhlak mulia.' },
  { letter: 'A', title: 'Amanah', description: 'Membiasakan tanggung jawab, kejujuran, dan sikap dapat dipercaya.' },
  { letter: 'M', title: 'Mandiri', description: 'Mendorong inisiatif, kemandirian, dan rasa percaya diri dalam belajar.' },
  { letter: 'A', title: 'Adaptif', description: 'Membentuk kesiapan untuk belajar, berkembang, dan menghadapi perubahan.' },
  { letter: 'H', title: 'Handal', description: 'Mengembangkan kompetensi, ketekunan, dan prestasi peserta didik.' },
];

const defaultVision =
  'Terwujudnya peserta didik yang beriman, berakhlak mulia, mandiri, adaptif, dan berprestasi berdasarkan nilai Islam terpadu.';

const defaultMissions = [
  'Menumbuhkan budaya ibadah, hafalan Al-Qur’an, dan akhlak mulia dalam kehidupan sehari-hari.',
  'Menyelenggarakan pembelajaran aktif yang membangun kemandirian, nalar kritis, dan prestasi akademik maupun non-akademik.',
  'Membina karakter RAMAH melalui pendampingan guru, keteladanan, dan sinergi bersama orang tua.',
];

export default async function ProfilePage() {
  const school = await getPublicSchoolSettings();
  const visionText = school.vision.trim() || defaultVision;
  const missionLines = school.mission
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-•*\d.)\s]+/, '').trim())
    .filter(Boolean);
  const missions = missionLines.length > 0 ? missionLines : defaultMissions;

  return (
    <PublicShell>
      <PageIntro
        eyebrow="MENGENAL SEKOLAH"
        title="Pendidikan yang menumbuhkan iman, ilmu, dan karakter."
        description={`${school.name}, ${school.address || 'Terbanggi Besar'}, mengusung nilai RAMAH sebagai arah pembentukan karakter peserta didik.`}
      />
      <main className="mx-auto max-w-7xl px-5 py-14 lg:px-8">
        <section className="grid gap-8 md:grid-cols-[.8fr_1.2fr] md:items-start">
          <div>
            <p className="text-xs font-bold tracking-[.2em] text-[#9a7c38]">TENTANG KAMI</p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight text-[#17382f]">Ruang bertumbuh untuk generasi masa depan.</h2>
          </div>
          <div className="space-y-4 text-sm leading-8 text-[#68756f]">
            <p>{school.name} merupakan lembaga pendidikan yang mengarahkan proses belajar pada penguatan nilai keislaman, pembentukan karakter, dan pengembangan potensi peserta didik.</p>
            <p>Melalui nilai RAMAH, sekolah berupaya membangun lingkungan pendidikan yang mendorong peserta didik menjadi pribadi yang berakhlak, bertanggung jawab, mandiri, terbuka terhadap perkembangan, dan memiliki kompetensi.</p>
          </div>
        </section>

        <section className="mt-14 grid gap-6 rounded-3xl bg-[#edf0e9] p-7 sm:p-10 md:grid-cols-2">
          <div>
            <div className="flex items-center gap-3">
              <Target className="text-[#9a7c38]" />
              <h2 className="text-2xl font-semibold text-[#17382f]">Visi Sekolah</h2>
            </div>
            <p className="mt-4 text-sm leading-7 text-[#495a52]">{visionText}</p>
          </div>
          <div>
            <div className="flex items-center gap-3">
              <BookOpen className="text-[#9a7c38]" />
              <h2 className="text-2xl font-semibold text-[#17382f]">Misi Sekolah</h2>
            </div>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-[#495a52]">
              {missions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-14">
          <div className="mb-7"><p className="text-xs font-bold tracking-[.2em] text-[#9a7c38]">NILAI SEKOLAH</p><h2 className="mt-3 text-3xl font-semibold text-[#17382f]">RAMAH</h2><p className="mt-2 text-sm text-[#68756f]">Lima nilai yang menjadi landasan karakter.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {values.map((item) => <article key={item.title} className="rounded-2xl border border-[#e1e6dd] bg-white p-5"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#073d32] text-lg font-bold text-[#d8bd76]">{item.letter}</div><h3 className="mt-5 font-bold text-[#17382f]">{item.title}</h3><p className="mt-2 text-xs leading-6 text-[#718078]">{item.description}</p></article>)}
          </div>
        </section>
        <section className="mt-14 grid gap-4 sm:grid-cols-3">
          {[{icon: BookOpen,title:'Pembelajaran',desc:'Mengembangkan kebiasaan belajar dan rasa ingin tahu.'},{icon: Heart,title:'Karakter',desc:'Membiasakan sikap santun, amanah, dan peduli.'},{icon: ShieldCheck,title:'Pendampingan',desc:'Mendukung proses tumbuh kembang peserta didik.'}].map(({icon: Icon,title,desc})=><div key={title} className="rounded-2xl border border-[#e1e6dd] bg-white p-6"><Icon className="text-[#9a7c38]" size={23}/><h3 className="mt-4 font-semibold text-[#17382f]">{title}</h3><p className="mt-2 text-sm leading-6 text-[#718078]">{desc}</p></div>)}
        </section>
      </main>
    </PublicShell>
  );
}
