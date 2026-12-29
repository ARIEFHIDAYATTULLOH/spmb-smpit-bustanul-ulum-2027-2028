import { cache } from 'react';
import Link from 'next/link';
import { GraduationCap, MessageCircle } from 'lucide-react';
import { getDb } from '@/lib/db';
import { RegistrationCTA, RegistrationStatusProvider } from '@/components/registration-cta';
import { connection } from 'next/server';

export type PublicSchoolSettings = {
  name: string;
  shortName: string;
  address: string;
  phone: string;
  email: string;
  whatsapp: string;
  logoUrl: string;
  vision: string;
  mission: string;
  publicNotice: string;
};

function sanitizeLogoUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return parsed.toString();
  } catch {
    return '';
  }
  return '';
}

export function buildWhatsappHref(rawPhone: string, schoolName: string): string | null {
  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  if (digits.length < 10 || digits.length > 15) return null;
  const text = `Assalamu'alaikum Panitia SPMB ${schoolName}, saya ingin bertanya mengenai informasi pendaftaran murid baru.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export const getPublicSchoolSettings = cache(async (): Promise<PublicSchoolSettings> => {
  await connection();
  const fallback: PublicSchoolSettings = {
    name: 'SMP IT Bustanul Ulum',
    shortName: 'SMP IT BUSTANUL ULUM',
    address: 'Terbanggi Besar',
    phone: '',
    email: '',
    whatsapp: '',
    logoUrl: '',
    vision: '',
    mission: '',
    publicNotice: '',
  };

  try {
    const prisma = await getDb();
    const rows = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: [
            'public.schoolName',
            'public.schoolShortName',
            'public.schoolAddress',
            'public.schoolPhone',
            'public.schoolEmail',
            'public.schoolWhatsapp',
            'public.schoolLogoUrl',
            'public.schoolVision',
            'public.schoolMission',
            'public.publicNotice',
          ],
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
      whatsapp: values.schoolWhatsapp || '',
      logoUrl: sanitizeLogoUrl(values.schoolLogoUrl || ''),
      vision: values.schoolVision || '',
      mission: values.schoolMission || '',
      publicNotice: values.publicNotice || '',
    };
  } catch (error) {
    console.error('[SPMB][PublicSite] using fallback school settings:', error);
    return fallback;
  }
});

const navItems = [
  { href: '/profil', label: 'Profil' },
  { href: '/persyaratan', label: 'Persyaratan' },
  { href: '/jadwal', label: 'Jadwal' },
  { href: '/pengumuman', label: 'Pengumuman' },
  { href: '/cek-status', label: 'Cek Status' },
  { href: '/hasil-seleksi', label: 'Hasil Seleksi' },
  { href: '/daftar-ulang', label: 'Daftar Ulang' },
];

export async function PublicHeader() {
  const school = await getPublicSchoolSettings();
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#062f28]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 lg:px-8">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#c8a85b]/60 bg-white/5 text-[#d8bf7d]">
            {school.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={school.logoUrl} alt={`Logo ${school.name}`} className="h-full w-full object-contain p-1" />
            ) : (
              <GraduationCap size={22} />
            )}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-bold tracking-wide sm:text-sm">{school.shortName.toUpperCase()}</span>
            <span className="block truncate text-[9px] tracking-[.2em] text-white/55">{school.address || 'TERBANGGI BESAR'}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-4 xl:flex">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href} className="whitespace-nowrap text-xs font-medium text-white/75 transition hover:text-white">{item.label}</Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-3">
          <Link href="/cek-status" className="hidden text-xs font-semibold text-white/85 hover:text-white sm:block xl:hidden">Cek Status</Link>
          <RegistrationCTA variant="header" />
        </div>
      </div>
      <nav aria-label="Navigasi publik" className="flex gap-4 overflow-x-auto border-t border-white/10 px-5 py-2.5 xl:hidden">
        {navItems.map((item) => (
          <Link key={item.href} href={item.href} className="shrink-0 text-[11px] font-medium text-white/80 hover:text-white">{item.label}</Link>
        ))}
      </nav>
    </header>
  );
}

export async function PublicFooter() {
  const school = await getPublicSchoolSettings();
  const waHref = buildWhatsappHref(school.whatsapp || school.phone, school.name);
  return (
    <footer className="border-t border-[#e4e8e0] bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-xs text-[#7b877f] sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <div>
          <p className="font-semibold text-[#17382f]">{school.name}</p>
          <p className="mt-1">{school.address || 'Terbanggi Besar'}</p>
          {(school.phone || school.email) && <p className="mt-1">{[school.phone, school.email].filter(Boolean).join(' · ')}</p>}
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
            >
              <MessageCircle size={14} /> Hubungi Panitia (WhatsApp)
            </a>
          )}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/profil" className="hover:text-[#17382f]">Profil</Link>
          <Link href="/persyaratan" className="hover:text-[#17382f]">Persyaratan</Link>
          <Link href="/jadwal" className="hover:text-[#17382f]">Jadwal</Link>
          <Link href="/pengumuman" className="hover:text-[#17382f]">Pengumuman</Link>
          <Link href="/cek-status" className="hover:text-[#17382f]">Cek Status</Link>
          <Link href="/hasil-seleksi" className="hover:text-[#17382f]">Hasil Seleksi</Link>
          <Link href="/daftar-ulang" className="hover:text-[#17382f]">Daftar Ulang</Link>
          <Link href="/admin" className="hover:text-[#17382f]">Portal Panitia</Link>
        </div>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <RegistrationStatusProvider>
      <div className="flex min-h-screen flex-col bg-[#fafbf8] text-[#17382f]">
        <PublicHeader />
        <div className="flex-1">{children}</div>
        <PublicFooter />
      </div>
    </RegistrationStatusProvider>
  );
}

export function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="bg-[#073d32] px-5 py-14 text-white lg:px-8">
      <div className="mx-auto max-w-7xl">
        <p className="text-xs font-bold uppercase tracking-[.22em] text-[#d8bd76]">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-white/70 sm:text-base">{description}</p>
      </div>
    </section>
  );
}
