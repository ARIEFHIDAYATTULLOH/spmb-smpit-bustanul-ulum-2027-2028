
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { WorkflowGridSkeleton } from '@/components/loading-skeleton';

type Stage = {
  key: string;
  label: string;
  count: number;
  detail: Record<string, unknown>;
};

type Warning = {
  code: string;
  severity: string;
  count: number;
  message: string;
};

type Payload = {
  academicYear: {
    id: string;
    code: string;
    name: string;
  } | null;
  checkedAt: string;
  totals?: {
    registrations: number;
    waves: number;
    activeSelectionComponents: number;
    eligibleForSelection: number;
    completedScores: number;
    expectedScores: number;
    scoreCompletion: number;
  };
  stages: Stage[];
  warnings: Warning[];
};

type WorkflowResponse = Payload & {
  error?: string;
};

const destinations: Record<string, string> = {
  registration: '/admin/pendaftar',
  verification: '/admin/pendaftar',
  selection: '/admin/seleksi',
  announcement: '/admin/hasil-seleksi',
  finance: '/admin/keuangan',
  reregistration: '/admin/daftar-ulang',
};

async function fetchWorkflowOverview(): Promise<Payload> {
  const response = await fetch('/api/admin/workflow/overview', {
    cache: 'no-store',
  });

  const result = (await response.json()) as WorkflowResponse;

  if (!response.ok) {
    throw new Error(
      result.error || 'Ringkasan belum dapat dimuat.',
    );
  }

  return result;
}

export default function WorkflowOverview() {
  const [data, setData] = useState<Payload | null>(null);
  const [message, setMessage] = useState('Memuat ringkasan alur kerja…');
  const [busy, setBusy] = useState(true);

  async function load() {
    setBusy(true);

    try {
      const result = await fetchWorkflowOverview();

      setData(result);

      setMessage(
        `Diperbarui ${new Date(result.checkedAt).toLocaleString('id-ID', {
          timeZone: 'Asia/Jakarta',
        })} WIB`,
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan saat memuat ringkasan.',
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let active = true;

    fetchWorkflowOverview()
      .then((result) => {
        if (!active) return;

        setData(result);

        setMessage(
          `Diperbarui ${new Date(result.checkedAt).toLocaleString('id-ID', {
            timeZone: 'Asia/Jakarta',
          })} WIB`,
        );
      })
      .catch((error: unknown) => {
        if (!active) return;

        setMessage(
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan saat memuat ringkasan.',
        );
      })
      .finally(() => {
        if (active) {
          setBusy(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-2xl border border-[#e1e7de] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">
            BUILD 29 · INTEGRASI ALUR
          </p>

          <h2 className="mt-1 text-lg font-semibold text-[#17382f]">
            Pusat kendali proses SPMB
          </h2>

          <p className="mt-1 text-sm text-[#68756f]">
            Ringkasan lintas modul untuk memantau perjalanan pendaftar sampai
            daftar ulang.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce4dc] px-3 py-2 text-sm font-semibold text-[#0b5946] transition hover:bg-emerald-50 disabled:opacity-50"
        >
          <RefreshCw size={14} className={busy ? 'animate-spin' : ''} />
          {busy ? 'Memuat…' : 'Perbarui'}
        </button>
      </div>

      <p role="status" className="mt-3 text-xs text-[#68756f]">
        {message}
      </p>

      {data?.academicYear && (
        <p className="mt-1 text-sm font-medium text-[#17382f]">
          {data.academicYear.name} · {data.academicYear.code}
        </p>
      )}

      {busy && !data && (
        <div className="mt-5 spmb-fade-in">
          <WorkflowGridSkeleton count={6} />
        </div>
      )}

      {data && (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.stages.map((stage) => (
              <Link
                key={stage.key}
                href={destinations[stage.key] || '/admin/dashboard'}
                className="rounded-xl border border-[#e8ede6] p-4 transition hover:border-[#9aaf9f] hover:bg-[#fbfcfa]"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#17382f]">
                    {stage.label}
                  </p>

                  <span className="text-xl font-bold tabular-nums text-[#0b5946]">
                    {stage.count.toLocaleString('id-ID')}
                  </span>
                </div>

                {stage.key === 'selection' && (
                  <p className="mt-2 text-xs text-[#68756f]">
                    Kelengkapan skor: {data.totals?.scoreCompletion ?? 0}%
                  </p>
                )}

                {stage.key === 'verification' && (
                  <p className="mt-2 text-xs text-[#68756f]">
                    Menunggu: {String(stage.detail.pending ?? 0)} · Perbaikan:{' '}
                    {String(stage.detail.needsRevision ?? 0)}
                  </p>
                )}

                {stage.key === 'reregistration' && (
                  <p className="mt-2 text-xs text-[#68756f]">
                    Diterima tanpa data daftar ulang:{' '}
                    {String(stage.detail.acceptedWithoutRecord ?? 0)}
                  </p>
                )}
              </Link>
            ))}
          </div>

          <div className="mt-5 rounded-xl bg-[#f7f9f6] p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-[#17382f]">
                Peringatan integrasi
              </h3>

              <span className="text-xs text-[#68756f]">
                {data.warnings.length} temuan
              </span>
            </div>

            {data.warnings.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {data.warnings.map((warning) => (
                  <li
                    key={warning.code}
                    className="flex flex-wrap items-start justify-between gap-2 text-sm"
                  >
                    <span
                      className={
                        warning.severity === 'critical'
                          ? 'text-rose-700'
                          : 'text-[#725b20]'
                      }
                    >
                      {warning.message}
                    </span>

                    <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-[#536158]">
                      {warning.count}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-[#0b5946]">
                Tidak ada anomali pada pemeriksaan ringkas ini.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
