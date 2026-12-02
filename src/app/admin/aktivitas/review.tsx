'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

type AuditRow = { id:string; action:string; entityType:string; entityId:string|null; beforeData:unknown; afterData:unknown; ipAddress:string|null; userAgent:string|null; createdAt:string; actor:{id:string;name:string;role:string}|null };
type Result = { logs:AuditRow[]; page:number; pageSize:number; total:number; pageCount:number; note:string };
const dateLocal=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const pretty=(value:unknown)=>JSON.stringify(value ?? null,null,2);
export default function AuditReview(){
 const today=new Date(); const first=new Date(today.getFullYear(),today.getMonth(),1);
 const [from,setFrom]=useState(dateLocal(first)); const [to,setTo]=useState(dateLocal(today)); const [action,setAction]=useState(''); const [entityType,setEntityType]=useState('');
 const [page,setPage]=useState(1); const [data,setData]=useState<Result|null>(null); const [busy,setBusy]=useState(false); const [message,setMessage]=useState('Memuat aktivitas…');
   const initialFilters = useRef({
    from,
    to,
    action,
    entityType,
  });

  const fetchAudit = useCallback(
    async (filters: {
      page: number;
      from: string;
      to: string;
      action: string;
      entityType: string;
    }): Promise<Result> => {
      const q = new URLSearchParams({
        page: String(filters.page),
        pageSize: '25',
      });

      if (filters.from) q.set('from', filters.from);
      if (filters.to) q.set('to', filters.to);
      if (filters.action.trim()) q.set('action', filters.action.trim());
      if (filters.entityType.trim()) {
        q.set('entityType', filters.entityType.trim());
      }

      const response = await fetch(`/api/admin/audit-logs?${q}`, {
        cache: 'no-store',
      });

      const result = (await response.json()) as Result & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(result.error || 'Audit gagal dimuat.');
      }

      return result;
    },
    [],
  );

  const load = useCallback(
    async (nextPage = page) => {
      setBusy(true);
      setMessage('Memuat aktivitas…');

      try {
        const result = await fetchAudit({
          page: nextPage,
          from,
          to,
          action,
          entityType,
        });

        setData(result);
        setPage(nextPage);
        setMessage(`${result.total} aktivitas ditemukan.`);
      } catch (error) {
        setData(null);
        setMessage(
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan.',
        );
      } finally {
        setBusy(false);
      }
    },
    [page, from, to, action, entityType, fetchAudit],
  );

  useEffect(() => {
    let active = true;
    const filters = initialFilters.current;

    fetchAudit({
      page: 1,
      ...filters,
    })
      .then((result) => {
        if (!active) return;

        setData(result);
        setPage(1);
        setMessage(`${result.total} aktivitas ditemukan.`);
      })
      .catch((error: unknown) => {
        if (!active) return;

        setData(null);
        setMessage(
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan.',
        );
      })
      .finally(() => {
        if (active) setBusy(false);
      });

    return () => {
      active = false;
    };
  }, [fetchAudit]);
 return <div className="space-y-5">
  <section className="rounded-2xl border border-[#e1e7de] bg-white p-5"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><label className="text-xs text-[#68756f]">Dari tanggal<input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"/></label><label className="text-xs text-[#68756f]">Sampai tanggal<input type="date" value={to} onChange={e=>setTo(e.target.value)} className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"/></label><label className="text-xs text-[#68756f]">Tindakan<input value={action} onChange={e=>setAction(e.target.value)} maxLength={80} placeholder="Contoh: PAYMENT" className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"/></label><label className="text-xs text-[#68756f]">Jenis data<input value={entityType} onChange={e=>setEntityType(e.target.value)} maxLength={80} placeholder="Contoh: Payment" className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"/></label><button disabled={busy} onClick={()=>void load(1)} className="self-end rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Terapkan filter</button></div><p role="status" className="mt-3 text-sm text-[#68756f]">{message}</p></section>
  <section className="rounded-2xl border border-[#e1e7de] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-[#17382f]">Riwayat aktivitas</h2><span className="text-xs text-[#68756f]">Maksimal 25 catatan per halaman</span></div><div className="mt-3 space-y-3">{data?.logs.map(row=><details key={row.id} className="rounded-xl border border-[#e7ece5] p-4"><summary className="cursor-pointer list-none"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-[#17382f]">{row.action} · {row.entityType}</p><p className="mt-1 text-xs text-[#68756f]">{row.actor?.name||'Akun tidak tersedia'} ({row.actor?.role||'—'}) · {row.entityId||'Tanpa ID entitas'}</p></div><time className="text-xs text-[#68756f]">{new Date(row.createdAt).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})} WIB</time></div></summary><div className="mt-4 grid gap-3 lg:grid-cols-2"><div><p className="mb-1 text-xs font-semibold text-[#68756f]">Data sebelum</p><pre className="max-h-64 overflow-auto rounded-lg bg-[#f6f8f5] p-3 text-xs">{pretty(row.beforeData)}</pre></div><div><p className="mb-1 text-xs font-semibold text-[#68756f]">Data sesudah</p><pre className="max-h-64 overflow-auto rounded-lg bg-[#f6f8f5] p-3 text-xs">{pretty(row.afterData)}</pre></div></div><p className="mt-3 text-xs text-[#68756f]">IP: {row.ipAddress||'—'} · User-Agent: {row.userAgent||'—'}</p></details>)}{data&&data.logs.length===0&&<p className="py-8 text-center text-sm text-[#68756f]">Tidak ada aktivitas pada filter ini.</p>}</div>{data&&<div className="mt-4 flex items-center justify-between border-t border-[#edf0eb] pt-4"><p className="text-xs text-[#68756f]">Halaman {data.page} dari {Math.max(1,data.pageCount)} · {data.total} catatan</p><div className="flex gap-2"><button disabled={busy||page<=1} onClick={()=>void load(page-1)} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Sebelumnya</button><button disabled={busy||page>=data.pageCount} onClick={()=>void load(page+1)} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40">Berikutnya</button></div></div>}</section>
  <p className="text-xs leading-5 text-[#68756f]">Catatan: halaman audit bersifat baca-saja. Kredensial dan pengenal pribadi tertentu disamarkan. Catatan audit bukan pengganti backup database atau penyimpanan log eksternal.</p>
 </div>;
}
