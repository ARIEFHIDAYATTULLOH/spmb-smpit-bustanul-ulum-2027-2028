import Link from 'next/link';

export default function ForbiddenPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f3f6f1] px-5">
      <section className="max-w-md rounded-3xl border border-[#e1e7de] bg-white p-8 text-center">
        <h1 className="text-2xl font-semibold text-[#17382f]">Akses tidak diizinkan</h1>
        <p className="mt-3 text-sm leading-6 text-[#68756f]">Akun kamu belum memiliki hak akses untuk halaman tersebut.</p>
        <Link href="/admin/dashboard" className="mt-6 inline-block font-semibold text-[#0b5946]">Kembali ke dashboard</Link>
      </section>
    </main>
  );
}
