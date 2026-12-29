import type { Metadata } from 'next';
import { PublicShell, PageIntro } from '@/components/public-site';
import StatusLookup from './lookup';

export const metadata: Metadata = {
  title: 'Cek Status Pendaftaran | SPMB SMP IT Bustanul Ulum',
  description: 'Periksa status pendaftaran dan verifikasi berkas SPMB SMP IT Bustanul Ulum.',
};

export default function StatusPage() {
  return (
    <PublicShell>
      <PageIntro
        eyebrow="STATUS PENDAFTARAN"
        title="Cek status pendaftaran."
        description="Pantau status verifikasi berkas dan tahapan seleksi menggunakan nomor pendaftaran dan kode akses Anda."
      />
      <main className="mx-auto max-w-5xl px-5 py-12">
        <StatusLookup />
        <p className="mx-auto mt-6 max-w-xl text-center text-xs leading-5 text-[#89938c]">
          Simpan nomor pendaftaran dan kode akses dengan baik. Hubungi panitia SPMB apabila Anda mengalami kendala verifikasi berkas.
        </p>
      </main>
    </PublicShell>
  );
}
