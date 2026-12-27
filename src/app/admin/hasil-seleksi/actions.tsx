'use client';
import { useState } from 'react';

type Candidate = { id: string; registrationNumber: string; name: string; nisn: string | null; wave: string; score: string | null; complete: boolean; result: string | null };
const resultLabels: Record<string, string> = { ACCEPTED: 'Diterima', WAITLISTED: 'Cadangan', NOT_ACCEPTED: 'Tidak diterima' };
export default function ResultActions({ candidates, canPublish, academicYearCode }: { candidates: Candidate[]; canPublish: boolean; academicYearCode: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState(`Pengumuman Hasil Seleksi SPMB ${academicYearCode}`);
  const [content, setContent] = useState(`Hasil seleksi penerimaan murid baru SMP IT Bustanul Ulum tahun pelajaran ${academicYearCode} telah diterbitkan. Calon murid dapat memeriksa hasil secara mandiri melalui halaman Cek Hasil Seleksi dengan memasukkan nomor pendaftaran dan NISN.`);
  async function decide(candidate: Candidate, status: string) {
    if (!candidate.complete) { setMessage(`Penilaian ${candidate.name} belum lengkap.`); return; }
    if (!confirm(`Tetapkan hasil ${candidate.name} sebagai "${resultLabels[status]}"?`)) return;
    setBusy(candidate.id); setMessage('');
    try {
      const response = await fetch('/api/admin/selection/results', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ registrationId: candidate.id, status }) });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Keputusan gagal disimpan.');
      setMessage(`Keputusan ${candidate.name} tersimpan. Muat ulang halaman untuk melihat status terbaru.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Terjadi kesalahan.'); }
    finally { setBusy(null); }
  }
  async function publish() {
    if (!confirm('Terbitkan pengumuman hasil seleksi dan buka hasil yang sudah diputuskan untuk pengecekan publik?')) return;
    setBusy('publish'); setMessage('');
    try {
      const response = await fetch('/api/admin/selection/publish', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, content }) });
      const data = (await response.json()) as { error?: string; resultCount?: number };
      if (!response.ok) throw new Error(data.error || 'Pengumuman gagal diterbitkan.');
      setMessage(`Pengumuman berhasil diterbitkan untuk ${data.resultCount} keputusan. Halaman publik: /pengumuman dan /hasil-seleksi.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Terjadi kesalahan.'); }
    finally { setBusy(null); }
  }
  return <>
    {message && <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{message}</p>}
    <div className="overflow-x-auto rounded-2xl border border-[#e1e7de] bg-white"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#f7f9f5] text-xs text-[#68756f]"><tr><th className="p-4">Nomor / Nama</th><th className="p-4">Gelombang</th><th className="p-4">Nilai akhir</th><th className="p-4">Kelengkapan</th><th className="p-4">Keputusan</th><th className="p-4">Tetapkan</th></tr></thead><tbody>{candidates.map((item) => <tr key={item.id} className="border-t border-[#edf1eb]"><td className="p-4"><strong>{item.registrationNumber}</strong><span className="block pt-1">{item.name}</span><span className="text-xs text-[#89938c]">NISN: {item.nisn || 'Belum ada'}</span></td><td className="p-4">{item.wave}</td><td className="p-4 font-semibold">{item.score ?? 'Belum dapat dihitung'}</td><td className="p-4">{item.complete ? <span className="text-emerald-800">Lengkap</span> : <span className="text-amber-800">Belum lengkap</span>}</td><td className="p-4">{item.result ? resultLabels[item.result] : 'Belum diputuskan'}</td><td className="p-4"><div className="flex flex-wrap gap-2">{(['ACCEPTED', 'WAITLISTED', 'NOT_ACCEPTED'] as const).map((status) => <button key={status} disabled={!canPublish || !item.complete || !!busy} onClick={() => decide(item, status)} className="rounded-lg border border-[#dce5da] px-2.5 py-2 text-xs font-semibold text-[#0b5946] disabled:cursor-not-allowed disabled:opacity-40">{busy === item.id ? 'Menyimpan…' : resultLabels[status]}</button>)}</div></td></tr>)}{!candidates.length && <tr><td colSpan={6} className="p-10 text-center text-[#718078]">Belum ada calon siswa yang masuk tahap seleksi.</td></tr>}</tbody></table></div>
    {canPublish && <section className="mt-7 rounded-2xl border border-[#e1e7de] bg-white p-5 sm:p-6"><p className="text-xs font-bold uppercase tracking-[.15em] text-[#a1843e]">Publikasi</p><h2 className="mt-1 text-lg font-semibold text-[#17382f]">Terbitkan pengumuman hasil seleksi</h2><label className="mt-4 block text-sm font-medium text-[#42534a]">Judul pengumuman<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} className="mt-1 w-full rounded-xl border border-[#dce5da] p-3" /></label><label className="mt-3 block text-sm font-medium text-[#42534a]">Isi pengumuman<textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} maxLength={5000} className="mt-1 w-full rounded-xl border border-[#dce5da] p-3" /></label><button onClick={publish} disabled={!!busy || title.trim().length < 5 || content.trim().length < 10} className="mt-4 rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white disabled:opacity-40">{busy === 'publish' ? 'Menerbitkan…' : 'Terbitkan pengumuman'}</button><p className="mt-3 text-xs leading-5 text-[#7a877f]">Publikasi membuka hasil keputusan yang sudah ditetapkan. Setiap calon siswa mengecek hasil menggunakan nomor pendaftaran dan NISN. Keputusan yang diperbarui setelah publikasi akan memerlukan publikasi ulang.</p></section>}
  </>;
}
