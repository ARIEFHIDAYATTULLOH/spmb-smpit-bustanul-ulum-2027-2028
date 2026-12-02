import { requireStaff } from '@/lib/auth/authorization';
import { SystemConfigManager } from './system-config-manager';

export const dynamic = 'force-dynamic';
export default async function SystemSettingsPage() {
  await requireStaff(['SUPER_ADMIN','ADMIN']);
  return <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8"><div><p className="text-sm font-semibold uppercase tracking-wide text-blue-700">Administrasi sistem</p><h1 className="mt-1 text-3xl font-bold text-slate-900">Pengaturan SPMB</h1><p className="mt-2 text-sm text-slate-600">Kelola identitas sekolah, tahun pelajaran, gelombang pendaftaran, persyaratan, dan pengumuman.</p></div><SystemConfigManager /></main>;
}
