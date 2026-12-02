'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Props = { registrationNumber: string; documentId: string; typeLabel: string; fileName: string; status: string; reviewNotes: string | null; reviewerName: string | null; reviewedAt: string | null };
const labels: Record<string, string> = { PENDING: 'Menunggu pemeriksaan', APPROVED: 'Disetujui', NEEDS_REVISION: 'Perlu perbaikan', REJECTED: 'Ditolak' };
export default function ReviewDocument(props: Props) {
  const router = useRouter();
  const [notes, setNotes] = useState(props.reviewNotes ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function review(status: 'APPROVED' | 'NEEDS_REVISION' | 'REJECTED') {
    setMessage('');
    if (status !== 'APPROVED' && notes.trim().length < 5) { setMessage('Isi catatan minimal 5 karakter untuk revisi atau penolakan.'); return; }
    if (!window.confirm(status === 'APPROVED' ? 'Setujui dokumen ini?' : status === 'NEEDS_REVISION' ? 'Kirim permintaan perbaikan dokumen?' : 'Tolak dokumen ini?')) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/registrations/${encodeURIComponent(props.registrationNumber)}/documents/${props.documentId}/review`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, notes }) });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) { setMessage(result.error ?? 'Pemeriksaan gagal disimpan.'); return; }
      setMessage('Perubahan berhasil disimpan.');
      router.refresh();
    } catch { setMessage('Tidak dapat menghubungi server.'); }
    finally { setBusy(false); }
  }
  return <div className="rounded-2xl border border-[#e4eae2] bg-[#fbfcfa] p-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-[#17382f]">{props.typeLabel}</p><p className="mt-1 break-all text-xs text-[#7a877f]">{props.fileName}</p><p className="mt-2 text-xs text-[#68756f]">Status: <strong>{labels[props.status] ?? props.status}</strong>{props.reviewerName ? ` · Diperiksa oleh ${props.reviewerName}` : ''}{props.reviewedAt ? ` · ${new Date(props.reviewedAt).toLocaleString('id-ID')}` : ''}</p></div><a href={`/api/admin/documents/${props.documentId}/file`} target="_blank" rel="noreferrer" className="rounded-lg border border-[#cbd8ce] px-3 py-2 text-xs font-semibold text-[#0b5946] hover:bg-white">Lihat dokumen ↗</a></div>
    {props.reviewNotes && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">Catatan terakhir: {props.reviewNotes}</p>}
    <label className="mt-4 block text-xs font-semibold text-[#526158]">Catatan pemeriksaan<textarea value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} rows={2} placeholder="Tulis alasan atau petunjuk perbaikan jika diperlukan" className="mt-2 w-full rounded-xl border border-[#dce4dc] bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-[#0b5946]" /></label>
    <div className="mt-3 flex flex-wrap gap-2"><button disabled={busy} onClick={() => review('APPROVED')} className="rounded-lg bg-[#0b5946] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Setujui</button><button disabled={busy} onClick={() => review('NEEDS_REVISION')} className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 disabled:opacity-50">Minta perbaikan</button><button disabled={busy} onClick={() => review('REJECTED')} className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50">Tolak dokumen</button></div>
    {message && <p role="status" className="mt-3 text-xs text-[#526158]">{message}</p>}
  </div>;
}
