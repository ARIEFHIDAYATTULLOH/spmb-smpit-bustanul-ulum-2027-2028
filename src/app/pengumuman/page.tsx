import type { Metadata } from 'next';
import { BellRing, Megaphone } from 'lucide-react';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { PageIntro, PublicShell } from '@/components/public-site';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Pengumuman SPMB | SMP IT Bustanul Ulum', description: 'Pengumuman resmi penerimaan murid baru SMP IT Bustanul Ulum.' };
export default async function AnnouncementsPage() {
  let activeYear: { id: string; code: string } | null = null;
  let announcements: { id: string; title: string; content: string; publishedAt: Date | null }[] = [];
  try {
    const prisma = await getDb();
    activeYear = await prisma.academicYear.findFirst({ where: { isActive: true }, select: { id: true, code: true } });
    announcements = activeYear
      ? await prisma.announcement.findMany({ where: { isPublished: true, academicYearId: activeYear.id }, orderBy: { publishedAt: 'desc' }, take: 30, select: { id: true, title: true, content: true, publishedAt: true } })
      : [];
  } catch (error) {
    console.error('[SPMB][Announcements] query failed:', error);
  }
  return <PublicShell><PageIntro eyebrow="INFORMASI RESMI" title={`Pengumuman SPMB${activeYear?.code ? ` ${activeYear.code}` : ''}.`} description="Pusat informasi resmi terkait pendaftaran, seleksi, hasil penerimaan, dan daftar ulang calon murid." /><main className="mx-auto max-w-5xl space-y-4 px-5 py-12">{announcements.length ? announcements.map((item) => <article key={item.id} className="rounded-2xl border border-[#e1e6dd] bg-white p-6 sm:p-8"><div className="flex items-start gap-4"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#edf0e9] text-[#9a7c38]"><Megaphone size={23}/></div><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-[#a1843e]">Pengumuman resmi · {item.publishedAt?.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p><h2 className="mt-2 text-xl font-semibold text-[#17382f]">{item.title}</h2><p className="mt-3 whitespace-pre-line text-sm leading-7 text-[#68756f]">{item.content}</p><Link href="/hasil-seleksi" className="mt-5 inline-flex rounded-xl bg-[#073d32] px-4 py-3 text-sm font-semibold text-white">Cek hasil seleksi →</Link></div></div></article>) : <section className="rounded-3xl border border-[#e1e6dd] bg-white p-8 text-center sm:p-12"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf0e9] text-[#9a7c38]"><Megaphone size={26}/></div><h2 className="mt-5 text-2xl font-semibold text-[#17382f]">Belum ada pengumuman</h2><p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-[#718078]">Pengumuman resmi akan ditampilkan di halaman ini setelah diterbitkan oleh panitia SPMB SMP IT Bustanul Ulum.</p><div className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#f3f6f1] px-4 py-2 text-xs font-semibold text-[#52635a]"><BellRing size={15}/> Silakan periksa kembali secara berkala</div></section>}</main></PublicShell>;
}
