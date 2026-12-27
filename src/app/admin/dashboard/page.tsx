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

export default async function AdminDashboardPage() {
  const [user, academicYearCode] = await Promise.all([requireStaff(), getActiveAcademicYearCode()]);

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
      <div className="mx-auto max-w-6xl px-5 py-10">
        <section className="rounded-3xl bg-[#073d32] p-7 text-white">
          <p className="text-sm text-white/70">Selamat datang</p>
          <h2 className="mt-2 text-2xl font-semibold">{user.name}</h2>
          <p className="mt-2 text-sm text-white/75">{user.email} · {roleLabels[user.role]}</p>
        </section>
        <section className="mt-7">
          <DashboardAnalytics />
        </section>
        <section className="mt-5">
          <WorkflowOverview />
        </section>
        {['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 16 · ARSIP DIGITAL</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Manajemen dokumen dan arsip</h3><p className="mt-1 text-sm text-[#68756f]">Cari dokumen, akses file privat, dan kelola pengarsipan tanpa menghapus file asli.</p></div><Link href="/admin/arsip" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka arsip dokumen →</Link></div></section>}
        {user.role === 'SUPER_ADMIN' && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 16 · BACKUP DATA</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Snapshot dan perlindungan data</h3><p className="mt-1 text-sm text-[#68756f]">Unduh snapshot data operasional SPMB dengan akses khusus Super Administrator.</p></div><Link href="/admin/backup" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka backup data →</Link></div></section>}
        {['SUPER_ADMIN', 'ADMIN'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 14 · KONFIGURASI</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Pengaturan sistem SPMB</h3><p className="mt-1 text-sm text-[#68756f]">Kelola identitas sekolah, tahun pelajaran, gelombang pendaftaran, persyaratan dokumen, dan pengumuman.</p></div><Link href="/admin/pengaturan" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka pengaturan SPMB →</Link></div></section>}
        {['SUPER_ADMIN', 'ADMIN'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 28 · AUDIT</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Tinjauan aktivitas petugas</h3><p className="mt-1 text-sm text-[#68756f]">Telusuri perubahan data, aktivitas akun, dan jejak tindakan administrator.</p></div><Link href="/admin/aktivitas" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka audit aktivitas →</Link></div></section>}
        {user.role === 'SUPER_ADMIN' && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 17 · KEAMANAN</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Keamanan dan sesi pengguna</h3><p className="mt-1 text-sm text-[#68756f]">Pantau sesi aktif, cabut akses perangkat, dan terapkan batas waktu sesi tidak aktif.</p></div><Link href="/admin/keamanan" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka keamanan sesi →</Link></div></section>}
        {user.role === 'SUPER_ADMIN' && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 13 · ADMINISTRASI</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Manajemen pengguna dan penugasan</h3><p className="mt-1 text-sm text-[#68756f]">Kelola akun petugas, hak akses modul, tugas tim, dan riwayat aktivitas.</p></div><Link href="/admin/pengguna" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka manajemen pengguna →</Link></div></section>}
        <section className="mt-7 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
            <p className="text-sm text-[#68756f]">Status autentikasi</p>
            <p className="mt-2 font-semibold text-[#0b5946]">Aktif</p>
          </div>
          <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
            <p className="text-sm text-[#68756f]">Hak akses</p>
            <p className="mt-2 font-semibold text-[#17382f]">{roleLabels[user.role]}</p>
          </div>
          <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
            <p className="text-sm text-[#68756f]">Modul aplikasi</p>
            <p className="mt-2 font-semibold text-[#17382f]">Dalam pembangunan</p>
          </div>
        </section>
        <section className="mt-7 rounded-2xl border border-[#e1e7de] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 05 · VERIFIKASI</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Manajemen pendaftar</h3><p className="mt-1 text-sm text-[#68756f]">Cari calon siswa, periksa data, dan tindak lanjuti dokumen pendaftaran.</p></div>
            {['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'].includes(user.role) ? <Link href="/admin/pendaftar" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka manajemen pendaftar →</Link> : <span className="rounded-xl bg-[#f3f6f1] px-4 py-3 text-xs text-[#68756f]">Akses verifikasi terbatas</span>}
          </div>
        </section>
        {['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 06 · SELEKSI</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Penilaian calon siswa</h3><p className="mt-1 text-sm text-[#68756f]">Atur enam komponen seleksi dan input nilai calon siswa yang sudah terverifikasi.</p></div><Link href="/admin/seleksi" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka modul seleksi →</Link></div></section>}
        {['SUPER_ADMIN', 'ADMIN'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 07 · HASIL SELEKSI</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Penetapan hasil dan pengumuman</h3><p className="mt-1 text-sm text-[#68756f]">Tetapkan hasil calon siswa dan terbitkan pengumuman resmi.</p></div><Link href="/admin/hasil-seleksi" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka hasil seleksi →</Link></div></section>}
        <p className="mt-7 text-sm leading-6 text-[#68756f]">BUILD 07 menyediakan penetapan hasil manual oleh administrator dan publikasi pengumuman. Bobot, ambang kelulusan, kuota, dan jadwal tetap mengikuti keputusan resmi sekolah.</p>

        { ['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 09 · KEUANGAN</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Master tarif dan diskon</h3><p className="mt-1 text-sm text-[#68756f]">Atur 22 level pekerjaan, tarif SPP/bangunan/pangkal, potongan prioritas, dan diskon pelunasan.</p></div><Link href="/admin/keuangan" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka pengaturan keuangan →</Link></div></section>}
        {['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 11 · LAPORAN</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Laporan keuangan</h3><p className="mt-1 text-sm text-[#68756f]">Rekap penerimaan berdasarkan periode, komponen, dan status transaksi.</p></div><Link href="/admin/laporan-keuangan" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka laporan keuangan →</Link></div></section>}
        {['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 10 · PEMBAYARAN</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Pembayaran dan verifikasi</h3><p className="mt-1 text-sm text-[#68756f]">Terbitkan tagihan, catat pembayaran SPP per bulan, bangunan, dan pangkal, lalu verifikasi transaksi.</p></div><Link href="/admin/pembayaran" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka modul pembayaran →</Link></div></section>}
        {['SUPER_ADMIN', 'ADMIN', 'PANITIA', 'VERIFIKATOR'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 15 · KOMUNIKASI</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Notifikasi pendaftar</h3><p className="mt-1 text-sm text-[#68756f]">Siapkan pesan WhatsApp untuk revisi dokumen, verifikasi, hasil seleksi, dan daftar ulang.</p></div><Link href="/admin/notifikasi" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka notifikasi →</Link></div></section>}
        {['SUPER_ADMIN', 'ADMIN', 'PANITIA'].includes(user.role) && <section className="mt-5 rounded-2xl border border-[#e1e7de] bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">BUILD 08 · DAFTAR ULANG</p><h3 className="mt-1 text-lg font-semibold text-[#17382f]">Manajemen daftar ulang</h3><p className="mt-1 text-sm text-[#68756f]">Kelola konfirmasi, biaya jika diberlakukan, pembayaran, dan status akhir calon siswa diterima.</p></div><Link href="/admin/daftar-ulang" className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946]">Buka daftar ulang →</Link></div></section>}
      </div>
    </main>
  );
}
