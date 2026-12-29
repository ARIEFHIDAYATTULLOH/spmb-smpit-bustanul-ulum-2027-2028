'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CloudUpload, Download, Eye, LoaderCircle, RefreshCw, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { CardListSkeleton, LoadingBar } from '@/components/loading-skeleton';

type BackupItem = {
  key: string;
  sizeBytes: number;
  uploadedAt: string;
  category: 'auto-rollover' | 'manual';
  academicYearCode: string | null;
};

type BackupPreview = {
  key: string;
  sizeBytes: number;
  exportedAt: string | null;
  reason: string | null;
  academicYearCode: string | null;
  createdBy: string | null;
  counts: {
    academicYears: number;
    waves: number;
    registrations: number;
    documents: number;
    selectionResults: number;
    reRegistrations: number;
    paymentTransactions: number;
    announcements: number;
  };
  registrationStatuses: Record<string, number>;
  verifiedRevenue: number;
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function fetchBackupList(): Promise<{
  backups: BackupItem[];
  storageAvailable: boolean;
  note: string;
}> {
  const r = await fetch('/api/admin/backups?mode=list', { cache: 'no-store' });
  const data = (await r.json()) as {
    backups?: BackupItem[];
    storageAvailable?: boolean;
    note?: string;
  };
  if (!r.ok) {
    return { backups: [], storageAvailable: false, note: data.note ?? 'Gagal memuat daftar arsip Cloudflare R2.' };
  }
  return {
    backups: data.backups ?? [],
    storageAvailable: data.storageAvailable ?? true,
    note: data.note ?? '',
  };
}

export default function BackupManager() {
  const [busy, setBusy] = useState<'download' | 'archive' | string | null>(null);
  const [message, setMessage] = useState('');
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [storageNote, setStorageNote] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [preview, setPreview] = useState<BackupPreview | null>(null);

  const loadBackups = useCallback(async () => {
    setLoadingList(true);
    try {
      const result = await fetchBackupList();
      setBackups(result.backups);
      setStorageAvailable(result.storageAvailable);
      setStorageNote(result.note);
    } catch {
      setStorageNote('Gagal memuat daftar arsip Cloudflare R2.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void fetchBackupList()
      .then((result) => {
        if (!active) return;
        setBackups(result.backups);
        setStorageAvailable(result.storageAvailable);
        setStorageNote(result.note);
      })
      .catch(() => {
        if (active) setStorageNote('Gagal memuat daftar arsip Cloudflare R2.');
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function downloadDirect() {
    setBusy('download');
    setMessage('');
    try {
      const r = await fetch('/api/admin/backups', { cache: 'no-store' });
      if (!r.ok) {
        const d = (await r.json().catch(() => ({}))) as { error?: string };
        setMessage(d.error || 'Backup gagal dibuat.');
        return;
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spmb-data-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage('Snapshot data berhasil diunduh. Simpan di lokasi terenkripsi dengan akses terbatas.');
    } catch {
      setMessage('Tidak dapat menghubungi server.');
    } finally {
      setBusy(null);
    }
  }

  async function archiveToR2() {
    setBusy('archive');
    setMessage('');
    try {
      const r = await fetch('/api/admin/backups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = (await r.json().catch(() => ({}))) as {
        error?: string;
        backup?: { key: string; sizeBytes: number };
      };
      if (!r.ok) {
        setMessage(data.error || 'Gagal menyimpan snapshot ke Cloudflare R2.');
        return;
      }
      setMessage(`Snapshot berhasil disimpan ke Cloudflare R2 (${data.backup?.key ?? 'backups/'}).`);
      await loadBackups();
    } catch {
      setMessage('Tidak dapat menghubungi server.');
    } finally {
      setBusy(null);
    }
  }

  async function downloadArchived(key: string) {
    setBusy(key);
    setMessage('');
    try {
      const r = await fetch(`/api/admin/backups?downloadKey=${encodeURIComponent(key)}`, {
        cache: 'no-store',
      });
      if (!r.ok) {
        const d = (await r.json().catch(() => ({}))) as { error?: string };
        setMessage(d.error || 'Gagal mengunduh arsip backup.');
        return;
      }
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = key.split('/').pop() || 'spmb-backup.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setMessage('Gagal mengunduh arsip backup.');
    } finally {
      setBusy(null);
    }
  }

  async function previewArchived(key: string) {
    setBusy(`preview:${key}`);
    setMessage('');
    try {
      const r = await fetch(`/api/admin/backups?previewKey=${encodeURIComponent(key)}`, {
        cache: 'no-store',
      });
      const data = (await r.json().catch(() => ({}))) as BackupPreview & { error?: string };
      if (!r.ok) {
        setMessage(data.error || 'Gagal memuat pratinjau arsip.');
        return;
      }
      setPreview(data);
    } catch {
      setMessage('Gagal memuat pratinjau arsip.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f6f1] px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link href="/admin/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold text-[#0b5946]">
          <ArrowLeft size={16} /> Kembali ke dashboard
        </Link>

        <section className="rounded-3xl border border-[#e1e7de] bg-white p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">
            PERLINDUNGAN DATA MULTI-TAHUN
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[#17382f]">Backup Data SPMB</h1>
          <p className="mt-2 text-sm leading-6 text-[#68756f]">
            Saat tahun ajaran baru diaktifkan di menu Pengaturan, data tahun ajaran sebelumnya akan otomatis diarsipkan sebagai snapshot JSON ke Cloudflare R2 (gratis hingga 10 GB). Anda juga dapat membuat, meninjau ringkasan, dan mengunduh snapshot kapan saja.
          </p>

          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="flex items-center gap-2 font-semibold text-emerald-900">
              <ShieldCheck size={18} /> Data yang disertakan
            </p>
            <p className="mt-2 text-sm leading-6 text-emerald-900">
              Tahun pelajaran, gelombang, data calon siswa dan wali, pendaftaran, metadata dokumen, seleksi, hasil, daftar ulang, tarif, tagihan, pembayaran, dan pengaturan sistem.
            </p>
          </div>

          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="flex items-center gap-2 font-semibold text-amber-950">
              <ShieldAlert size={18} /> Batasan penting
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-amber-950">
              <li>File dokumen asli tetap tersimpan aman di Cloudflare R2; snapshot JSON menyimpan metadata dokumen.</li>
              <li>Hash kata sandi, sesi, token akses, dan token reset tidak disertakan.</li>
              <li>File backup berisi data pribadi calon siswa dan wali. Simpan terenkripsi dan batasi akses.</li>
              <li>Pemulihan snapshot harus melalui prosedur DBA dan diuji pada database terpisah terlebih dahulu.</li>
            </ul>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button
              disabled={busy !== null}
              onClick={() => void downloadDirect()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#073d32] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Download size={17} />
              {busy === 'download' ? 'Menyiapkan snapshot...' : 'Unduh snapshot ke komputer'}
            </button>
            <button
              disabled={busy !== null || !storageAvailable}
              onClick={() => void archiveToR2()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#073d32] bg-white px-4 py-3 text-sm font-semibold text-[#073d32] disabled:opacity-50"
            >
              <CloudUpload size={17} />
              {busy === 'archive' ? 'Menyimpan ke R2...' : 'Simpan snapshot ke Cloudflare R2'}
            </button>
          </div>

          {message && (
            <p role="status" className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              {message}
            </p>
          )}
        </section>

        {preview && (
          <section className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">
                  PRATINJAU ARSIP R2
                </p>
                <h2 className="mt-1 text-lg font-bold text-[#17382f]">
                  {preview.academicYearCode ? `Tahun Pelajaran ${preview.academicYearCode}` : 'Snapshot Lengkap'}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {preview.key} · {formatBytes(preview.sizeBytes)}
                  {preview.exportedAt ? ` · Diekspor ${new Date(preview.exportedAt).toLocaleString('id-ID')}` : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup pratinjau"
                onClick={() => setPreview(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl bg-[#f3f6f1] p-3.5">
                <p className="text-xs text-[#68756f]">Total Pendaftar</p>
                <p className="mt-1 text-xl font-bold text-[#17382f]">{preview.counts.registrations}</p>
              </div>
              <div className="rounded-xl bg-[#f3f6f1] p-3.5">
                <p className="text-xs text-[#68756f]">Dokumen Terdata</p>
                <p className="mt-1 text-xl font-bold text-[#17382f]">{preview.counts.documents}</p>
              </div>
              <div className="rounded-xl bg-[#f3f6f1] p-3.5">
                <p className="text-xs text-[#68756f]">Daftar Ulang</p>
                <p className="mt-1 text-xl font-bold text-[#17382f]">{preview.counts.reRegistrations}</p>
              </div>
              <div className="rounded-xl bg-[#f3f6f1] p-3.5">
                <p className="text-xs text-[#68756f]">Penerimaan Terverifikasi</p>
                <p className="mt-1 text-base font-bold text-emerald-800">
                  Rp {Number(preview.verifiedRevenue || 0).toLocaleString('id-ID')}
                </p>
              </div>
            </div>

            {Object.keys(preview.registrationStatuses).length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-[#52635a]">Ringkasan status pendaftaran</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(preview.registrationStatuses).map(([status, count]) => (
                    <span
                      key={status}
                      className="rounded-full border border-[#dce4dc] bg-white px-3 py-1 text-xs font-medium text-[#17382f]"
                    >
                      {status}: <strong>{count}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        <section className="rounded-3xl border border-[#e1e7de] bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#17382f]">Arsip Backup di Cloudflare R2</h2>
              <p className="mt-1 text-xs text-[#68756f]">
                Mencakup backup otomatis saat pergantian tahun ajaran dan backup manual.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadBackups()}
              disabled={loadingList}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <RefreshCw size={14} className={loadingList ? 'animate-spin' : ''} /> Muat ulang
            </button>
          </div>

          {storageNote && (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">{storageNote}</p>
          )}

          <div className="mt-4 space-y-2">
            {loadingList ? (
              <div className="space-y-3 py-2">
                <LoadingBar label="Memuat daftar arsip backup dari Cloudflare R2…" />
                <CardListSkeleton count={3} />
              </div>
            ) : backups.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
                Belum ada arsip backup tersimpan di Cloudflare R2. Backup otomatis akan terbuat setiap kali Anda mengaktifkan tahun ajaran baru.
              </p>
            ) : (
              backups.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e7ece4] p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          item.category === 'auto-rollover'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.category === 'auto-rollover' ? 'Otomatis Ganti Tahun' : 'Manual'}
                      </span>
                      {item.academicYearCode && (
                        <span className="text-xs font-semibold text-[#17382f]">
                          TA {item.academicYearCode}
                        </span>
                      )}
                      <span className="text-xs text-slate-500">{formatBytes(item.sizeBytes)}</span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-600">{item.key}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {new Date(item.uploadedAt).toLocaleString('id-ID')}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void previewArchived(item.key)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#073d32] bg-white px-3 py-2 text-xs font-semibold text-[#073d32] transition hover:bg-emerald-50 disabled:opacity-50"
                    >
                      {busy === `preview:${item.key}` ? <LoaderCircle size={14} className="animate-spin" /> : <Eye size={14} />}
                      {busy === `preview:${item.key}` ? 'Memuat...' : 'Pratinjau'}
                    </button>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void downloadArchived(item.key)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#073d32] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0b5946] disabled:opacity-50"
                    >
                      {busy === item.key ? <LoaderCircle size={14} className="animate-spin" /> : <Download size={14} />}
                      {busy === item.key ? 'Mengunduh...' : 'Unduh'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
