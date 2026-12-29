'use client';
import { useState, type FormEvent } from 'react';
import { LoaderCircle } from 'lucide-react';
const labels: Record<string, string> = { ACCEPTED: 'DITERIMA', WAITLISTED: 'CADANGAN', NOT_ACCEPTED: 'BELUM DITERIMA' };
export default function ResultLookup() {
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [nisn, setNisn] = useState('');
  const [result, setResult] = useState<{ applicantName: string; status: string; finalScore: string | null } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(''); setResult(null);
    try {
      const response = await fetch('/api/public/selection-result', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ registrationNumber, nisn }) });
      const data = (await response.json()) as { error?: string; applicantName: string; status: string; finalScore: string | null };
      if (!response.ok) throw new Error(data.error || 'Hasil belum tersedia.');
      setResult(data);
    } catch (err) { setError(err instanceof Error ? err.message : 'Tidak dapat memeriksa hasil.'); }
    finally { setLoading(false); }
  }
  return <section className="mx-auto max-w-xl rounded-3xl border border-[#e1e7de] bg-white p-6 shadow-sm sm:p-8"><div className="mb-6"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">PENCARIAN HASIL</p><h2 className="mt-2 text-xl font-semibold text-[#17382f]">Periksa hasil seleksi</h2><p className="mt-2 text-sm leading-6 text-[#718078]">Masukkan nomor pendaftaran dan NISN sesuai data saat mendaftar.</p></div><form onSubmit={submit} className="space-y-4"><label className="block text-sm font-medium text-[#42534a]">Nomor pendaftaran<input required value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} autoComplete="off" placeholder="SPMB-XXXXXXXX" className="mt-1 w-full rounded-xl border border-[#dce5da] p-3" /></label><label className="block text-sm font-medium text-[#42534a]">NISN (10 digit)<input required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={nisn} onChange={(e) => setNisn(e.target.value.replace(/\D/g, '').slice(0, 10))} autoComplete="off" placeholder="Masukkan 10 digit NISN" className="mt-1 w-full rounded-xl border border-[#dce5da] p-3" /></label><button disabled={loading || nisn.length !== 10 || !registrationNumber.trim()} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#073d32] px-5 py-3 font-semibold text-white transition hover:bg-[#0b5946] disabled:opacity-50">{loading && <LoaderCircle size={17} className="animate-spin" />}{loading ? 'Memeriksa…' : 'Periksa hasil seleksi'}</button></form>{error && <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 spmb-fade-in">{error}</p>}{result && <div className="mt-6 rounded-2xl border border-[#dce5da] bg-[#f7f9f5] p-5 spmb-fade-in"><p className="text-xs font-bold uppercase tracking-wider text-[#68756f]">Hasil seleksi</p><h3 className="mt-2 text-lg font-semibold text-[#17382f]">{result.applicantName}</h3><p className="mt-4 rounded-xl bg-[#073d32] px-4 py-4 text-center text-xl font-bold tracking-wide text-white">{labels[result.status] || 'HASIL TERSEDIA'}</p>{result.finalScore !== null && <p className="mt-3 text-sm text-[#52635a]">Nilai akhir: <strong>{result.finalScore}</strong></p>}<p className="mt-4 text-xs leading-5 text-[#7a877f]">Informasi ini merupakan hasil yang telah dipublikasikan oleh panitia SPMB.</p></div>}</section>;
}
