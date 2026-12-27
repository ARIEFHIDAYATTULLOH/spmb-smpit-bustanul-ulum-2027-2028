'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { LockKeyhole, LoaderCircle, ShieldCheck } from 'lucide-react';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as { error?: string; redirectTo?: string };
      if (!response.ok) {
        setError(result.error ?? 'Login gagal. Silakan coba kembali.');
        return;
      }
      window.location.assign(result.redirectTo ?? '/admin/dashboard');
    } catch {
      setError('Tidak dapat menghubungi server. Periksa koneksi lalu coba kembali.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f3f6f1] px-5 py-10">
      <section className="w-full max-w-md rounded-3xl border border-[#e1e7de] bg-white p-8 shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#073d32] text-[#d8bd76]">
          <LockKeyhole size={26} />
        </div>
        <div className="mt-5 text-center">
          <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a1843e]">SMP IT Bustanul Ulum</p>
          <h1 className="mt-2 text-2xl font-semibold text-[#17382f]">Portal Panitia</h1>
          <p className="mt-2 text-sm leading-6 text-[#68756f]">Masuk menggunakan akun resmi panitia SPMB SMP IT Bustanul Ulum.</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label className="block text-sm font-medium text-[#34483f]">
            Email
            <input
              type="email"
              autoComplete="username"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#dce4dc] px-4 py-3 text-sm outline-none transition focus:border-[#0b5946] focus:ring-2 focus:ring-[#0b5946]/10"
              placeholder="nama@sekolah.sch.id"
            />
          </label>
          <label className="block text-sm font-medium text-[#34483f]">
            Kata sandi
            <input
              type="password"
              autoComplete="current-password"
              required
              maxLength={200}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#dce4dc] px-4 py-3 text-sm outline-none transition focus:border-[#0b5946] focus:ring-2 focus:ring-[#0b5946]/10"
              placeholder="Masukkan kata sandi"
            />
          </label>

          {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#073d32] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[#0b5946] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <LoaderCircle size={17} className="animate-spin" /> : <ShieldCheck size={17} />}
            {loading ? 'Memeriksa akun...' : 'Masuk ke dashboard'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs leading-5 text-[#7b8780]">
          Akses hanya untuk petugas yang diberi wewenang. Seluruh aktivitas penting dicatat.
        </p>
        <div className="mt-6 text-center">
          <Link href="/" className="text-sm font-semibold text-[#0b5946] hover:underline">Kembali ke website</Link>
        </div>
      </section>
    </main>
  );
}
