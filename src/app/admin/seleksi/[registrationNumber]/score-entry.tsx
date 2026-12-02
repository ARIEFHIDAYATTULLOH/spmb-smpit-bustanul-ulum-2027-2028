'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Component = { id: string; name: string; description: string | null; maxScore: number; weight: number | null; isRequired: boolean; isActive: boolean; score: number | null; notes: string };
export default function ScoreEntry({ registrationId, components }: { registrationId: string; components: Component[] }) {
  const router = useRouter();
  const [values, setValues] = useState(components.map((item) => ({ ...item, scoreText: item.score === null ? '' : String(item.score) })));
  const [busy, setBusy] = useState<string | null>(null); const [message, setMessage] = useState('');
  async function save(item: typeof values[number]) {
    setMessage('');
    if (item.scoreText.trim() === '' || !Number.isFinite(Number(item.scoreText)) || Number(item.scoreText) < 0 || Number(item.scoreText) > item.maxScore) { setMessage(`Masukkan nilai 0 sampai ${item.maxScore} untuk ${item.name}.`); return; }
    setBusy(item.id);
    try {
      const response = await fetch('/api/admin/selection/scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ registrationId, componentId: item.id, score: Number(item.scoreText), notes: item.notes }) });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) { setMessage(data.error || 'Nilai gagal disimpan.'); return; }
      setMessage(`Nilai ${item.name} berhasil disimpan.`); router.refresh();
    } catch { setMessage('Tidak dapat menghubungi server.'); } finally { setBusy(null); }
  }
  return <div className="space-y-4">{values.map((item, index) => <section key={item.id} className="rounded-2xl border border-[#e3eae1] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.13em] text-[#a1843e]">Komponen {index + 1}{item.isRequired ? ' · Wajib' : ' · Opsional'}</p><h3 className="mt-1 font-semibold text-[#17382f]">{item.name}</h3>{item.description && <p className="mt-1 text-sm leading-5 text-[#68756f]">{item.description}</p>}</div><div className="text-right"><p className="text-xs text-[#7a877f]">Nilai maksimal</p><p className="text-lg font-semibold text-[#17382f]">{item.maxScore}</p>{item.weight !== null && <p className="text-xs text-[#7a877f]">Bobot {item.weight}%</p>}</div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-[.45fr_1fr] sm:items-end"><label className="text-xs font-semibold text-[#526158]">Nilai<input type="number" min="0" max={item.maxScore} step="0.01" value={item.scoreText} onChange={(e) => setValues((prev) => prev.map((entry) => entry.id === item.id ? { ...entry, scoreText: e.target.value } : entry))} className="mt-2 w-full rounded-xl border border-[#dce4dc] bg-white px-3 py-3 text-base text-[#17382f] outline-none focus:border-[#0b5946]" placeholder={`0–${item.maxScore}`} /></label><label className="text-xs font-semibold text-[#526158]">Catatan penilaian<textarea rows={2} maxLength={1000} value={item.notes} onChange={(e) => setValues((prev) => prev.map((entry) => entry.id === item.id ? { ...entry, notes: e.target.value } : entry))} className="mt-2 w-full rounded-xl border border-[#dce4dc] bg-white px-3 py-3 text-sm text-[#17382f] outline-none focus:border-[#0b5946]" placeholder="Catatan evaluator (opsional)" /></label></div>
    <div className="mt-3 flex items-center justify-between gap-3"><p className="text-xs text-[#7a877f]">{item.score === null ? 'Belum dinilai' : `Nilai tersimpan: ${item.score}`}</p><button disabled={busy !== null} onClick={() => save(item)} className="rounded-xl bg-[#073d32] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0b5946] disabled:opacity-50">{busy === item.id ? 'Menyimpan…' : 'Simpan nilai'}</button></div>
  </section>)}<p role="status" aria-live="polite" className="text-sm text-[#526158]">{message}</p></div>;
}
