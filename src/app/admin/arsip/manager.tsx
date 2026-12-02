'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Archive, Download, RefreshCw, Search, ShieldCheck, Undo2 } from 'lucide-react';
type Doc = { id:string; type:string; originalName:string; mimeType:string; sizeBytes:number; status:string; uploadedAt:string; reviewedAt:string|null; archivedAt:string|null; archiveReason:string|null; registration:{registrationNumber:string; applicant:{fullName:string}; academicYear:{code:string}}; archivedBy:{name:string}|null };
const label:Record<string,string>={FAMILY_CARD:'Kartu Keluarga',BIRTH_CERTIFICATE:'Akta Kelahiran',PHOTO:'Pas Foto',GRADUATION_CERTIFICATE:'Ijazah',SCHOOL_REPORT:'Rapor',OTHER:'Lainnya'};
export default function DocumentArchiveManager(){
 const [docs,setDocs]=useState<Doc[]>([]); const [q,setQ]=useState(''); const [status,setStatus]=useState('ALL'); const [archived,setArchived]=useState('ALL'); const [busy,setBusy]=useState(''); const [message,setMessage]=useState(''); const [archivedCount,setArchivedCount]=useState(0);
   const fetchArchive = useCallback(async () => {
    const params = new URLSearchParams({
      q,
      status,
      archived,
    });

    const response = await fetch(
      `/api/admin/documents/archive?${params}`,
      { cache: 'no-store' },
    );

    const data = (await response.json()) as {
      documents?: Doc[];
      archivedCount?: number;
      error?: string;
    };

    return {
      ok: response.ok,
      data,
    };
  }, [q, status, archived]);

  const refresh = useCallback(async () => {
    try {
      const result = await fetchArchive();

      if (result.ok) {
        setDocs(result.data.documents || []);
        setArchivedCount(result.data.archivedCount || 0);
      } else {
        setMessage(result.data.error || 'Gagal memuat arsip.');
      }
    } catch {
      setMessage('Koneksi ke server gagal.');
    }
  }, [fetchArchive]);

  useEffect(() => {
    let active = true;

    fetchArchive()
      .then(({ ok, data }) => {
        if (!active) return;

        if (ok) {
          setDocs(data.documents || []);
          setArchivedCount(data.archivedCount || 0);
        } else {
          setMessage(data.error || 'Gagal memuat arsip.');
        }
      })
      .catch(() => {
        if (active) {
          setMessage('Koneksi ke server gagal.');
        }
      });

    return () => {
      active = false;
    };
  }, [fetchArchive]);
 async function toggle(doc:Doc){if(doc.archivedAt){if(!window.confirm(`Keluarkan ${doc.originalName} dari arsip?`))return;}
 const reason=doc.archivedAt?'':window.prompt('Alasan pengarsipan dokumen (minimal 5 karakter):')||''; if(!doc.archivedAt&&reason.trim().length<5)return;
 setBusy(doc.id);try{const r=await fetch(`/api/admin/documents/${doc.id}/archive`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({archived:!doc.archivedAt,reason})});const d = (await r.json()) as { error?: string };setMessage(r.ok?(doc.archivedAt?'Dokumen dikeluarkan dari arsip.':'Dokumen berhasil diarsipkan.'):d.error||'Gagal memperbarui arsip.');if(r.ok)await refresh();}catch{setMessage('Koneksi ke server gagal.');}finally{setBusy('');}}
 return <main className="min-h-screen bg-[#f3f6f1] px-4 py-7 sm:px-6"><div className="mx-auto max-w-7xl"><Link href="/admin/dashboard" className="text-sm font-semibold text-[#0b5946]">← Kembali ke dashboard</Link><div className="mt-5 flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">BUILD 16 · ARSIP DIGITAL</p><h1 className="mt-1 text-2xl font-bold text-[#17382f]">Manajemen Dokumen dan Arsip</h1><p className="mt-2 max-w-3xl text-sm text-[#68756f]">Cari dokumen pendaftar, akses file privat, dan arsipkan dokumen yang tidak lagi aktif diproses. Pengarsipan tidak menghapus file asli.</p></div><div className="flex gap-2"><Link href="/admin/backup" className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold">Backup data</Link><button onClick={()=>void refresh()} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold"><RefreshCw size={15}/> Segarkan</button></div></div>
 <div className="mt-6 grid gap-3 sm:grid-cols-3"><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-[#718078]">Dokumen ditampilkan</p><p className="mt-1 text-2xl font-bold text-[#17382f]">{docs.length}</p><p className="text-xs text-[#849087]">Maksimal 150 hasil per pencarian</p></div><div className="rounded-2xl border bg-white p-4"><p className="text-xs text-[#718078]">Total dokumen diarsipkan</p><p className="mt-1 text-2xl font-bold text-[#17382f]">{archivedCount}</p></div><div className="rounded-2xl border bg-white p-4"><p className="flex items-center gap-2 text-xs text-[#718078]"><ShieldCheck size={14}/> Penyimpanan privat</p><p className="mt-1 text-sm font-semibold text-[#17382f]">File tetap di Google Drive privat</p><p className="text-xs text-[#849087]">Tidak ada tautan publik permanen</p></div></div>
 <section className="mt-5 rounded-2xl border bg-white p-4"><div className="grid gap-3 md:grid-cols-[1fr_180px_180px]"><label className="relative"><Search size={16} className="absolute left-3 top-3 text-slate-400"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Cari nama siswa, nomor pendaftaran, nama file" className="w-full rounded-xl border py-2.5 pl-9 pr-3 text-sm"/></label><select value={status} onChange={e=>setStatus(e.target.value)} className="rounded-xl border px-3 py-2.5 text-sm"><option value="ALL">Semua status</option><option value="PENDING">Menunggu</option><option value="APPROVED">Disetujui</option><option value="NEEDS_REVISION">Perlu revisi</option><option value="REJECTED">Ditolak</option><option value="VOIDED">Dibatalkan</option></select><select value={archived} onChange={e=>setArchived(e.target.value)} className="rounded-xl border px-3 py-2.5 text-sm"><option value="ALL">Semua arsip</option><option value="NO">Aktif</option><option value="YES">Diarsipkan</option></select></div>{message&&<p role="status" className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{message}</p>}
 <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="pb-3">Pendaftar</th><th className="pb-3">Dokumen</th><th className="pb-3">Status</th><th className="pb-3">Diunggah</th><th className="pb-3">Arsip</th><th className="pb-3">Aksi</th></tr></thead><tbody>{docs.map(d=><tr key={d.id} className="border-b border-slate-100"><td className="py-3"><p className="font-semibold text-[#17382f]">{d.registration.applicant.fullName}</p><p className="text-xs text-slate-500">{d.registration.registrationNumber} · {d.registration.academicYear.code}</p></td><td className="py-3"><p className="font-medium">{label[d.type]||d.type}</p><p className="max-w-[240px] truncate text-xs text-slate-500">{d.originalName} · {(d.sizeBytes/1024).toFixed(0)} KB</p></td><td className="py-3">{d.status}</td><td className="py-3 text-xs">{new Date(d.uploadedAt).toLocaleDateString('id-ID')}</td><td className="py-3 text-xs">{d.archivedAt?<>Diarsipkan<br/>{new Date(d.archivedAt).toLocaleDateString('id-ID')}<br/>{d.archivedBy?.name||'Petugas'}</>:'Aktif'}</td><td className="py-3"><div className="flex flex-wrap gap-2"><a href={`/api/admin/documents/${d.id}/file`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold"><Download size={13}/> Buka</a><button disabled={busy===d.id} onClick={()=>void toggle(d)} className="inline-flex items-center gap-1 rounded-lg bg-[#073d32] px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{d.archivedAt?<Undo2 size={13}/>:<Archive size={13}/>}{d.archivedAt?'Pulihkan':'Arsipkan'}</button></div></td></tr>)}{docs.length===0&&<tr><td colSpan={6} className="py-10 text-center text-sm text-slate-500">Tidak ada dokumen sesuai filter.</td></tr>}</tbody></table></div></section>
 <section className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Kebijakan retensi dan keamanan:</strong> BUILD 16 tidak menghapus dokumen secara otomatis. Masa retensi harus ditetapkan sekolah sesuai ketentuan yang berlaku. Penghapusan permanen dari Google Drive dan database memerlukan prosedur terpisah, persetujuan berwenang, dan backup yang dapat diverifikasi.</section></div></main>;
}
