'use client';

import { useMemo, useState } from 'react';

type Payment = { id: string; component: 'SPP' | 'BUILDING' | 'PANGKAL'; amount: number; method: string; reference: string | null; notes: string | null; status: string; paidAt: string; verifiedAt: string | null; verifiedBy: string | null; rejectionReason: string | null; proofOriginalName: string | null; receiptNumber: string | null; voidReason: string | null; sppMonths: string[] };
type Data = { registration: { registrationNumber: string; applicantName: string }; assessment: { status: string; academicYearCode: string; due: Record<string, number>; amountDueAfterSpecial: number; amountDueIfSettled: number; settlementDiscountSpp: number; settlementDiscountBuilding: number }; paid: Record<string, number>; pending: Record<string, number>; remaining: Record<string, number>; verifiedSppPeriods: string[]; settlementEligible: boolean; payments: Payment[] };
const fmt = (v: number) => `Rp${Number(v || 0).toLocaleString('id-ID')}`;
const componentName: Record<string, string> = { SPP: 'SPP', BUILDING: 'Bangunan', PANGKAL: 'Pangkal' };
const paymentStatusName: Record<string, string> = { VERIFIED: 'Terverifikasi', REJECTED: 'Ditolak', VOIDED: 'Dikoreksi/dibatalkan', PENDING_VERIFICATION: 'Menunggu' };
function monthsForYear(code: string) {
  const match = /^(\d{4})\/(\d{4})$/.exec(code); if (!match) return [];
  const start = Number(match[1]); const end = Number(match[2]);
  return Array.from({ length: 12 }, (_, i) => { const month = (6 + i) % 12 + 1; const year = month >= 7 ? start : end; return `${year}-${String(month).padStart(2, '0')}`; });
}

export default function PaymentManager({ canVerify }: { canVerify: boolean }) {
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [data, setData] = useState<Data | null>(null);
  const [component, setComponent] = useState<'SPP' | 'BUILDING' | 'PANGKAL'>('SPP');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('BANK_TRANSFER');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [sppMonths, setSppMonths] = useState<string[]>([]);
  const [message, setMessage] = useState('Masukkan nomor pendaftaran untuk melihat tagihan.');
  const [busy, setBusy] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);

  const months = useMemo(() => data ? monthsForYear(data.assessment.academicYearCode) : [], [data]);
  async function load(number = registrationNumber) {
    if (!number.trim()) { setMessage('Nomor pendaftaran wajib diisi.'); return; }
    setBusy(true); setMessage('Memuat tagihan dan riwayat pembayaran…');
    try {
      const response = await fetch(`/api/admin/finance/payments?registrationNumber=${encodeURIComponent(number.trim())}`, { cache: 'no-store' });
      const result = (await response.json()) as Data & { error?: string }; if (!response.ok) throw new Error(result.error || 'Gagal memuat pembayaran.');
      setData(result); setRegistrationNumber(number.trim()); setMessage('Data pembayaran berhasil dimuat.');
    } catch (error) { setData(null); setMessage(error instanceof Error ? error.message : 'Terjadi kesalahan.'); }
    finally { setBusy(false); }
  }
  async function issue() {
    if (!data) return; setBusy(true); setMessage('Menerbitkan tagihan…');
    try { const response = await fetch('/api/admin/finance/assessment/issue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ registrationNumber: data.registration.registrationNumber }) }); const result = (await response.json()) as { error?: string }; if (!response.ok) throw new Error(result.error || 'Gagal menerbitkan tagihan.'); await load(); setMessage('Tagihan berhasil diterbitkan.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Gagal menerbitkan tagihan.'); }
    finally { setBusy(false); }
  }
  async function recordPayment() {
    if (!data) return; setBusy(true); setMessage('Mencatat pembayaran…');
    try { const response = await fetch('/api/admin/finance/payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ registrationNumber: data.registration.registrationNumber, component, amount: Number(amount), method, reference, notes, sppMonths: component === 'SPP' ? sppMonths : [] }) }); const result = (await response.json()) as { error?: string; paymentId?: string }; if (!response.ok) throw new Error(result.error || 'Gagal mencatat pembayaran.');
      if (proofFile && !result.paymentId) throw new Error('Pembayaran tercatat, tetapi ID transaksi tidak diterima sehingga bukti belum dapat diunggah.');
      if (proofFile && result.paymentId) { const form = new FormData(); form.append('file', proofFile); const upload = await fetch(`/api/admin/finance/payments/${result.paymentId}/proof`, { method: 'POST', body: form }); const uploaded = (await upload.json()) as { error?: string }; if (!upload.ok) throw new Error(`Pembayaran tercatat, tetapi bukti gagal diunggah: ${uploaded.error || 'kesalahan penyimpanan'}`); }
      setAmount(''); setReference(''); setNotes(''); setSppMonths([]); setProofFile(null); await load(); setMessage('Pembayaran dicatat dan menunggu verifikasi.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Gagal mencatat pembayaran.'); }
    finally { setBusy(false); }
  }
  async function review(paymentId: string, action: 'VERIFY' | 'REJECT') {
    if (action === 'REJECT' && rejectReason.trim().length < 3) { setMessage('Alasan penolakan minimal 3 karakter.'); return; }
    setBusy(true); setMessage('Memproses verifikasi…');
    try { const response = await fetch(`/api/admin/finance/payments/${paymentId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(action === 'VERIFY' ? { action } : { action, reason: rejectReason }) }); const result = (await response.json()) as { error?: string; settlementEligible?: boolean }; if (!response.ok) throw new Error(result.error || 'Gagal memproses pembayaran.'); setRejectReason(''); await load(); setMessage(action === 'VERIFY' ? (result.settlementEligible ? 'Pembayaran diverifikasi. Syarat diskon pelunasan telah terpenuhi.' : 'Pembayaran diverifikasi.') : 'Pembayaran ditolak. Periode SPP yang ditolak dapat dicatat ulang.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Gagal memproses pembayaran.'); }
    finally { setBusy(false); }
  }

  async function uploadProof(paymentId: string, file: File) {
    setBusy(true); setMessage('Mengunggah bukti pembayaran…');
    try { const form = new FormData(); form.append('file', file); const response = await fetch(`/api/admin/finance/payments/${paymentId}/proof`, { method: 'POST', body: form }); const result = (await response.json()) as { error?: string }; if (!response.ok) throw new Error(result.error || 'Upload bukti gagal.'); await load(); setMessage('Bukti pembayaran berhasil diunggah.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Upload bukti gagal.'); }
    finally { setBusy(false); }
  }
  async function voidPayment(paymentId: string) {
    const reason = window.prompt('Alasan koreksi/pembatalan transaksi (minimal 5 karakter):');
    if (!reason || reason.trim().length < 5) { setMessage('Koreksi dibatalkan. Alasan minimal 5 karakter wajib diisi.'); return; }
    setBusy(true); setMessage('Menyimpan koreksi transaksi…');
    try { const response = await fetch(`/api/admin/finance/payments/${paymentId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'VOID', reason }) }); const result = (await response.json()) as { error?: string }; if (!response.ok) throw new Error(result.error || 'Koreksi gagal.'); await load(); setMessage('Transaksi dikoreksi/dibatalkan dan dicatat dalam audit.'); }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Koreksi gagal.'); }
    finally { setBusy(false); }
  }

  return <div className="space-y-5">
    <section className="rounded-2xl border border-[#e1e7de] bg-white p-5"><h2 className="text-lg font-semibold text-[#17382f]">Cari tagihan calon siswa</h2><div className="mt-3 flex flex-col gap-2 sm:flex-row"><input value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="Nomor pendaftaran SPMB2728-…" className="min-w-0 flex-1 rounded-xl border border-[#dce4dc] px-4 py-3 text-sm" /><button disabled={busy} onClick={() => load()} className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Cari tagihan</button></div><p role="status" className="mt-3 text-sm text-[#68756f]">{message}</p></section>
    {data && <>
      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#a1843e]">{data.registration.registrationNumber}</p><h2 className="mt-1 text-xl font-semibold text-[#17382f]">{data.registration.applicantName}</h2><p className="mt-1 text-sm text-[#68756f]">Tahun pelajaran {data.assessment.academicYearCode} · Status tagihan: {data.assessment.status}</p>{data.assessment.status === 'ISSUED' && <a className="mt-2 inline-block text-xs font-semibold text-[#0b5946] underline" href={`/api/admin/finance/assessment/${encodeURIComponent(data.registration.registrationNumber)}/invoice`} target="_blank" rel="noreferrer">Cetak rincian tagihan (PDF)</a>}</div>{data.assessment.status === 'DRAFT' && canVerify && <button disabled={busy} onClick={issue} className="rounded-xl bg-[#073d32] px-4 py-2.5 text-sm font-semibold text-white">Terbitkan tagihan</button>}</div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">{(['SPP','BUILDING','PANGKAL'] as const).map((key) => <div key={key} className="rounded-xl bg-[#f5f7f3] p-4"><p className="text-sm font-semibold text-[#17382f]">{componentName[key]}</p><p className="mt-2 text-lg font-semibold">{fmt(data.assessment.due[key])}</p><p className="mt-2 text-xs text-[#68756f]">Terverifikasi: {fmt(data.paid[key])}</p><p className="text-xs text-[#68756f]">Menunggu: {fmt(data.pending[key])}</p><p className="mt-1 text-xs font-semibold text-[#0b5946]">Sisa: {fmt(data.remaining[key])}</p></div>)}</div>
        <div className="mt-4 rounded-xl border border-[#e1e7de] p-4"><p className="text-sm font-semibold text-[#17382f]">Diskon pelunasan</p><p className="mt-1 text-sm text-[#68756f]">Potensial: {fmt(data.assessment.settlementDiscountSpp + data.assessment.settlementDiscountBuilding)} (SPP dan bangunan saja)</p><p className={`mt-2 text-sm font-semibold ${data.settlementEligible ? 'text-emerald-700' : 'text-[#8a6b25]'}`}>{data.settlementEligible ? 'Syarat pelunasan terpenuhi berdasarkan pembayaran terverifikasi.' : `Belum memenuhi syarat. Periode SPP terverifikasi: ${data.verifiedSppPeriods.length}/12.`}</p><p className="mt-1 text-xs text-[#68756f]">Diskon ditandai memenuhi syarat setelah SPP 12 bulan, bangunan, dan pangkal lunas. Pemberian/pencatatan kredit diskon final memerlukan prosedur persetujuan tersendiri.</p></div>
      </section>
      {data.assessment.status === 'ISSUED' && <section className="rounded-2xl border border-[#e1e7de] bg-white p-5"><h2 className="text-lg font-semibold text-[#17382f]">Catat pembayaran</h2><p className="mt-1 text-sm text-[#68756f]">Setiap catatan akan menunggu verifikasi administrator. Untuk SPP, tandai periode yang dibayar agar 12 bulan dapat dilacak tanpa duplikasi.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label className="text-xs text-[#68756f]">Komponen<select value={component} onChange={(e) => { setComponent(e.target.value as typeof component); setSppMonths([]); }} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"><option value="SPP">SPP</option><option value="BUILDING">Bangunan</option><option value="PANGKAL">Pangkal</option></select></label><label className="text-xs text-[#68756f]">Nominal pembayaran<input type="number" min="1" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Masukkan nominal rupiah" className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" /></label><label className="text-xs text-[#68756f]">Metode pembayaran<select value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"><option value="BANK_TRANSFER">Transfer bank</option><option value="CASH">Tunai</option><option value="QRIS">QRIS</option><option value="OTHER">Lainnya</option></select></label><label className="text-xs text-[#68756f]">Referensi / nomor bukti<input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={120} placeholder="Nomor referensi (opsional)" className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" /></label><label className="text-xs text-[#68756f] sm:col-span-2">Catatan<textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={2} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm" /></label></div>
        <label className="mt-3 block text-xs text-[#68756f]">Bukti pembayaran (PDF/JPG/PNG, maksimal 5 MB)<input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => setProofFile(e.target.files?.[0] || null)} className="mt-1 block w-full rounded-lg border px-3 py-2.5 text-sm" /></label>
        {component === 'SPP' && <fieldset className="mt-4 rounded-xl bg-[#f5f7f3] p-4"><legend className="px-1 text-sm font-semibold text-[#17382f]">Periode SPP yang dibayar</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{months.map((month) => <label key={month} className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={data.verifiedSppPeriods.includes(month) || data.payments.some((p) => p.status === 'PENDING_VERIFICATION' && p.sppMonths.includes(month))} checked={sppMonths.includes(month)} onChange={(e) => setSppMonths((current) => e.target.checked ? [...current, month] : current.filter((item) => item !== month))} />{month}</label>)}</div><p className="mt-2 text-xs text-[#68756f]">Periode yang sudah terverifikasi atau sedang menunggu verifikasi tidak dapat dipilih ulang. Pembayaran tambahan SPP tanpa periode dapat dicatat sebagai pelunasan sisa nominal.</p></fieldset>}
        <button disabled={busy || Number(amount) <= 0} onClick={recordPayment} className="mt-4 rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Simpan pembayaran</button></section>}
      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5"><h2 className="text-lg font-semibold text-[#17382f]">Riwayat pembayaran</h2>{data.payments.length === 0 ? <p className="mt-3 text-sm text-[#68756f]">Belum ada pembayaran tercatat.</p> : <div className="mt-4 space-y-3">{data.payments.map((payment) => <article key={payment.id} className="rounded-xl border border-[#e6ebe4] p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="font-semibold text-[#17382f]">{componentName[payment.component]} · {fmt(payment.amount)}</p><p className="mt-1 text-xs text-[#68756f]">{payment.method.replace('_',' ')} · {payment.reference || 'Tanpa referensi'} · {new Date(payment.paidAt).toLocaleString('id-ID')}</p>{payment.sppMonths.length > 0 && <p className="mt-1 text-xs text-[#68756f]">Periode: {payment.sppMonths.join(', ')}</p>}</div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${payment.status === 'VERIFIED' ? 'bg-emerald-50 text-emerald-700' : payment.status === 'REJECTED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>{paymentStatusName[payment.status] || payment.status}</span></div>{payment.proofOriginalName && <p className="mt-2 text-xs text-[#68756f]">Bukti: <a className="font-semibold text-[#0b5946] underline" href={`/api/admin/finance/payments/${payment.id}/proof`} target="_blank" rel="noreferrer">{payment.proofOriginalName}</a></p>}{payment.receiptNumber && <p className="mt-2 text-xs"><a className="font-semibold text-[#0b5946] underline" href={`/api/admin/finance/payments/${payment.id}/receipt`} target="_blank" rel="noreferrer">Cetak kuitansi {payment.receiptNumber} (PDF)</a></p>}{payment.voidReason && <p className="mt-2 text-xs text-red-700">Alasan koreksi: {payment.voidReason}</p>}{payment.rejectionReason && <p className="mt-2 text-xs text-red-700">Alasan: {payment.rejectionReason}</p>}{canVerify && payment.status === 'PENDING_VERIFICATION' && <div className="mt-3 flex flex-wrap gap-2"><button disabled={busy} onClick={() => review(payment.id, 'VERIFY')} className="rounded-lg bg-[#073d32] px-3 py-2 text-xs font-semibold text-white">Verifikasi</button><button disabled={busy} onClick={() => review(payment.id, 'REJECT')} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">Tolak</button><input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Alasan jika ditolak" className="min-w-[180px] flex-1 rounded-lg border px-3 py-2 text-xs" /></div>}
        {payment.status === 'PENDING_VERIFICATION' && !payment.proofOriginalName && <label className="mt-3 block text-xs text-[#68756f]">Unggah bukti untuk transaksi ini<input type="file" accept="application/pdf,image/jpeg,image/png" disabled={busy} onChange={(e) => { const file=e.target.files?.[0]; if(file) void uploadProof(payment.id,file); }} className="mt-1 block w-full rounded-lg border px-3 py-2 text-xs" /></label>}
        {canVerify && payment.status === 'VERIFIED' && <button disabled={busy} onClick={() => voidPayment(payment.id)} className="mt-3 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">Koreksi / batalkan transaksi</button>}
        {payment.verifiedBy && <p className="mt-2 text-xs text-[#68756f]">Diverifikasi oleh {payment.verifiedBy}</p>}</article>)}</div>}</section>
    </>}
  </div>;
}
