import { cache } from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';
import { getDb } from '@/lib/db';
import { RegistrationCTA, RegistrationStatusProvider } from '@/components/registration-cta';
import { connection } from 'next/server';

const getPublicSchoolSettings = cache(async () => {
  await connection();
  const fallback = {
    name: 'SMP IT Bustanul Ulum',
    shortName: 'SMP IT BUSTANUL ULUM',
    address: 'Terbanggi Besar',
    phone: '',
    email: '',
  };

  try {
    const prisma = await getDb();
    const rows = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: ['public.schoolName', 'public.schoolShortName', 'public.schoolAddress', 'public.schoolPhone', 'public.schoolEmail'],
        },
      },
    });
    const values: Record<string, string> = {};
    for (const row of rows) values[row.key.replace('public.', '')] = typeof row.value === 'string' ? row.value : '';
    return {
      name: values.schoolName || fallback.name,
      shortName: values.schoolShortName || fallback.shortName,
      address: values.schoolAddress || fallback.address,
      phone: values.schoolPhone || '',
      email: values.schoolEmail || '',
    };
  } catch (error) {
    console.error('[SPMB][PublicSite] using fallback school settings:', error);
    return fallback;
  }
});

const navItems = [
  { href: '/profil', label: 'Profil Sekolah' },
  { href: '/persyaratan', label: 'Persyaratan' },
  { href: '/jadwal', label: 'Jadwal' },
  { href: '/pengumuman', label: 'Pengumuman' },
];

export async function PublicHeader() {
  const school = await getPublicSchoolSettings();
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#062f28]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c8a85b]/60 bg-white/5 text-[#d8bf7d]">
            <GraduationCap size={22} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-bold tracking-wide sm:text-sm">{school.shortName.toUpperCase()}</span>
            <span className="block text-[9px] tracking-[.2em] text-white/55">{school.address || 'TERBANGGI BESAR'}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-5 lg:flex">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="text-xs font-medium text-white/75 transition hover:text-white">{item.label}</Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          <Link href="/cek-status" className="hidden text-xs font-semibold text-white/80 hover:text-white sm:block">Cek Status</Link>
          <RegistrationCTA variant="header" />
        </div>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t border-white/10 px-5 py-2.5 lg:hidden">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} className="shrink-0 text-[11px] font-medium text-white/75">{item.label}</Link>
        ))}
      </nav>
    </header>
  );
}

export async function PublicFooter() {
  const school = await getPublicSchoolSettings();
  return (
    <footer className="border-t border-[#e4e8e0] bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-xs text-[#7b877f] sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <div>
          <p className="font-semibold text-[#17382f]">{school.name}</p>
          <p className="mt-1">{school.address || 'Terbanggi Besar'}</p>
          {(school.phone || school.email) && <p className="mt-1">{[school.phone, school.email].filter(Boolean).join(' · ')}</p>}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/profil" className="hover:text-[#17382f]">Profil</Link>
          <Link href="/persyaratan" className="hover:text-[#17382f]">Persyaratan</Link>
          <Link href="/jadwal" className="hover:text-[#17382f]">Jadwal</Link>
          <Link href="/pengumuman" className="hover:text-[#17382f]">Pengumuman</Link>
          <Link href="/admin" className="hover:text-[#17382f]">Portal Panitia</Link>
        </div>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return <RegistrationStatusProvider><div className="min-h-screen bg-[#f7f8f4]"><PublicHeader />{children}<PublicFooter /></div></RegistrationStatusProvider>;
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="bg-[#073d32] px-5 py-14 text-white sm:py-20">
      <div className="mx-auto max-w-7xl">
        <p className="text-[10px] font-bold tracking-[.25em] text-[#dfc782]">{eyebrow}</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-sm leading-7 text-white/70 sm:text-base">{description}</p>
      </div>
    </section>
  );
}
