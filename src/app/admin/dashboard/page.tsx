import { requireStaff } from '@/lib/auth/authorization';
import { getActiveAcademicYearCode } from '@/lib/academic-year';
import SignOutButton from './sign-out-button';
import Link from 'next/link';
import DashboardAnalytics from './analytics';
import WorkflowOverview from './workflow-overview';

export const dynamic = 'force-dynamic';

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrator',
  ADMIN: 'Administrator',
  VERIFIKATOR: 'Verifikator',
  PANITIA: 'Panitia',
};

type ModuleCard = {
  category: string;
  title: string;
  description: string;
  href: string;
  cta: string;
  roles: string[];
};

const MODULE_CARDS: ModuleCard[] = [
  {
    category: 'VERIFIKASI',
    title: 'Manajemen pendaftar',
    description: 'Cari calon siswa, periksa data, reset kode akses, dan tindak lanjuti dokumen pendaftaran.',
    href: '/admin/pendaftar',
    cta: 'Buka pendaftar',
    roles: ['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'],
  },
  {
    category: 'SELEKSI',
    title: 'Penilaian calon siswa',
    description: 'Atur komponen seleksi dan input nilai calon siswa yang sudah terverifikasi.',
    href: '/admin/seleksi',
    cta: 'Buka seleksi',
    roles: ['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'],
  },
  {
    category: 'HASIL SELEKSI',
    title: 'Penetapan hasil & pengumuman',
    description: 'Tetapkan kelulusan calon siswa secara manual dan terbitkan pengumuman resmi.',
    href: '/admin/hasil-seleksi',
    cta: 'Buka hasil seleksi',
    roles: ['SUPER_ADMIN', 'ADMIN'],
  },
  {
    category: 'DAFTAR ULANG',
    title: 'Manajemen daftar ulang',
    description: 'Kelola konfirmasi, biaya jika diberlakukan, pembayaran, dan status akhir calon siswa diterima.',
    href: '/admin/daftar-ulang',
    cta: 'Buka daftar ulang',
    roles: ['SUPER_ADMIN', 'ADMIN', 'PANITIA'],
  },
  {
    category: 'KEUANGAN',
    title: 'Master tarif dan diskon',
    description: 'Atur level pekerjaan, tarif SPP/bangunan/pangkal, potongan prioritas, dan diskon pelunasan.',
    href: '/admin/keuangan',
    cta: 'Buka pengaturan tarif',
    roles: ['SUPER_ADMIN', 'ADMIN', 'PANITIA'],
  },
  {
    category: 'PEMBAYARAN',
    title: 'Pembayaran dan verifikasi',
    description: 'Terbitkan tagihan, catat pembayaran SPP, bangunan, dan pangkal, lalu verifikasi transaksi.',
    href: '/admin/pembayaran',
    cta: 'Buka pembayaran',
    roles: ['SUPER_ADMIN', 'ADMIN', 'PANITIA'],
  },
  {
    category: 'LAPORAN',
    title: 'Laporan keuangan',
    description: 'Rekap penerimaan berdasarkan tahun ajaran, periode, komponen, dan ekspor Excel.',
    href: '/admin/laporan-keuangan',
    cta: 'Buka laporan',
    roles: ['SUPER_ADMIN', 'ADMIN', 'PANITIA'],
  },
  {
    category: 'KOMUNIKASI',
    title: 'Notifikasi pendaftar',
    description: 'Siapkan pesan WhatsApp untuk revisi dokumen, verifikasi, hasil seleksi, dan daftar ulang.',
    href: '/admin/notifikasi',
    cta: 'Buka notifikasi',
    roles: ['SUPER_ADMIN', 'ADMIN', 'PANITIA', 'VERIFIKATOR'],
  },
  {
    category: 'ARSIP DIGITAL',
    title: 'Manajemen dokumen & arsip',
    description: 'Cari dokumen, akses file privat di Cloudflare R2, dan kelola pengarsipan.',
    href: '/admin/arsip',
    cta: 'Buka arsip',
    roles: ['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'],
  },
  {
    category: 'KONFIGURASI',
    title: 'Pengaturan sistem SPMB',
    description: 'Kelola identitas sekolah, visi-misi, tahun pelajaran, gelombang, syarat dokumen, dan pengumuman.',
    href: '/admin/pengaturan',
    cta: 'Buka pengaturan',
    roles: ['SUPER_ADMIN', 'ADMIN'],
  },
  {
    category: 'BACKUP DATA',
    title: 'Snapshot & arsip Cloudflare R2',
    description: 'Lihat pratinjau, buat, dan unduh arsip data otomatis antar tahun ajaran.',
    href: '/admin/backup',
    cta: 'Buka backup',
    roles: ['SUPER_ADMIN'],
  },
  {
    category: 'ADMINISTRASI',
    title: 'Manajemen pengguna & tugas',
    description: 'Kelola akun petugas, hak akses modul, tugas tim, dan riwayat aktivitas.',
    href: '/admin/pengguna',
    cta: 'Buka pengguna',
    roles: ['SUPER_ADMIN'],
  },
  {
    category: 'KEAMANAN',
    title: 'Keamanan & sesi pengguna',
    description: 'Pantau sesi aktif, cabut akses perangkat, dan kontrol batas waktu sesi.',
    href: '/admin/keamanan',
    cta: 'Buka keamanan',
    roles: ['SUPER_ADMIN'],
  },
  {
    category: 'AUDIT',
    title: 'Tinjauan aktivitas petugas',
    description: 'Telusuri perubahan data, aktivitas akun, dan jejak tindakan administrator.',
    href: '/admin/aktivitas',
    cta: 'Buka audit',
    roles: ['SUPER_ADMIN', 'ADMIN'],
  },
];

export default async function AdminDashboardPage() {
  const [user, academicYearCode] = await Promise.all([requireStaff(), getActiveAcademicYearCode()]);
  const accessibleModules = MODULE_CARDS.filter((item) => item.roles.includes(user.role));

  return (
    <main className="min-h-screen bg-[#f3f6f1]">
      <header className="border-b border-[#e1e7de] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">SPMB {academicYearCode}</p>
            <h1 className="mt-1 text-lg font-semibold text-[#17382f]">Dashboard Panitia</h1>
          </div>
          <SignOutButton />
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8">
        <section className="rounded-3xl bg-[#073d32] p-7 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-white/70">Selamat datang</p>
              <h2 className="mt-1 text-2xl font-semibold">{user.name}</h2>
              <p className="mt-1.5 text-sm text-white/75">{user.email} · {roleLabels[user.role]}</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-right">
              <p className="text-[11px] uppercase tracking-wider text-white/65">Tahun Pelajaran Aktif</p>
              <p className="mt-1 text-lg font-bold text-[#d8bd76]">{academicYearCode}</p>
            </div>
          </div>
        </section>

        <section className="mt-6">
          <DashboardAnalytics />
        </section>

        <section className="mt-6">
          <WorkflowOverview />
        </section>

        <section className="mt-8">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">AKSES CEPAT MODUL</p>
            <h3 className="mt-1 text-lg font-semibold text-[#17382f]">Pintasan operasional panitia</h3>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {accessibleModules.map((mod) => (
              <div
                key={mod.href}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e1e7de] bg-white p-5 transition hover:border-[#b9ccb9]"
              >
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#a1843e]">{mod.category}</p>
                  <h4 className="mt-1 text-base font-semibold text-[#17382f]">{mod.title}</h4>
                  <p className="mt-1 text-sm leading-6 text-[#68756f]">{mod.description}</p>
                </div>
                <div>
                  <Link
                    href={mod.href}
                    className="inline-flex rounded-xl bg-[#073d32] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0b5946]"
                  >
                    {mod.cta} →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
