
'use client';

import { useCallback, useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { KpiSkeletonGrid, LoadingBar, TableSkeleton } from '@/components/loading-skeleton';

type Row = {
  id: string;
  receiptNumber: string | null;
  registrationNumber: string;
  applicantName: string;
  component: string;
  amount: number;
  status: string;
  method: string;
  paidAt: string;
  verifiedBy: string | null;
  reference: string | null;
  voidReason: string | null;
};

type YearOption = {
  id: string;
  code: string;
  isActive: boolean;
};

type Report = {
  years?: YearOption[];
  totals: {
    verified: number;
    pending: number;
    rejected: number;
    voided: number;
  };
  summary: Record<string, Record<string, number>>;
  rows: Row[];
};

type ReportResult = {
  data: Report;
  message: string;
};

const money = (n: number) =>
  `Rp ${Number(n || 0).toLocaleString('id-ID')}`;

const names: Record<string, string> = {
  SPP: 'SPP',
  BUILDING: 'Bangunan',
  PANGKAL: 'Pangkal',
};

const statuses: Record<string, string> = {
  VERIFIED: 'Terverifikasi',
  PENDING_VERIFICATION: 'Menunggu',
  REJECTED: 'Ditolak',
  VOIDED: 'Dikoreksi/dibatalkan',
};

function getLocalDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

async function fetchReport(from: string, to: string, academicYearId: string): Promise<ReportResult> {
  const qs = new URLSearchParams({ from, to });
  if (academicYearId) qs.set('academicYearId', academicYearId);
  const response = await fetch(
    `/api/admin/finance/reports?${qs.toString()}`,
    { cache: 'no-store' }
  );

  const result: unknown = await response.json();

  if (!response.ok) {
    const errorMessage =
      typeof result === 'object' &&
      result !== null &&
      'error' in result &&
      typeof result.error === 'string'
        ? result.error
        : 'Laporan gagal dimuat.';

    throw new Error(errorMessage);
  }

  const report = result as Report;

  return {
    data: report,
    message: `${report.rows.length} transaksi ditemukan.`,
  };
}

export default function FinanceReport() {
  const today = new Date();
  const first = new Date(today.getFullYear(), today.getMonth(), 1);

  const [from, setFrom] = useState(getLocalDate(first));
  const [to, setTo] = useState(getLocalDate(today));
  const [academicYearId, setAcademicYearId] = useState('');
  const [years, setYears] = useState<YearOption[]>([]);
  const [data, setData] = useState<Report | null>(null);
  const [message, setMessage] = useState(
    'Pilih periode lalu tekan Tampilkan laporan.'
  );
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setMessage('Memuat laporan...');

    try {
      const result = await fetchReport(from, to, academicYearId);
      setData(result.data);
      if (result.data.years) setYears(result.data.years);
      setMessage(result.message);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Terjadi kesalahan.'
      );
      setData(null);
    } finally {
      setBusy(false);
    }
  }, [from, to, academicYearId]);

  useEffect(() => {
    let active = true;

    void fetchReport(from, to, academicYearId)
      .then((result) => {
        if (!active) return;
        setData(result.data);
        if (result.data.years) setYears(result.data.years);
        setMessage(result.message);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMessage(
          error instanceof Error ? error.message : 'Terjadi kesalahan.'
        );
        setData(null);
      })
      .finally(() => {
        if (active) setBusy(false);
      });

    return () => {
      active = false;
    };
  }, [from, to, academicYearId]);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs text-[#68756f]">
            Tahun ajaran
            <select
              value={academicYearId}
              onChange={(e) => setAcademicYearId(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"
            >
              <option value="">Semua tahun ajaran</option>
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.code}{year.isActive ? ' (Aktif)' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-[#68756f]">
            Dari tanggal
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"
            />
          </label>

          <label className="text-xs text-[#68756f]">
            Sampai tanggal
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2.5 text-sm"
            />
          </label>

          <button
            disabled={busy}
            onClick={() => void load()}
            className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0b5946] disabled:opacity-50"
          >
            {busy && <LoaderCircle size={16} className="animate-spin" />}
            {busy ? 'Memuat…' : 'Tampilkan laporan'}
          </button>

          <a
            href={`/api/admin/finance/reports/export?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}${academicYearId ? `&academicYearId=${encodeURIComponent(academicYearId)}` : ''}`}
            className="self-end rounded-xl border border-[#0b5946] px-5 py-3 text-center text-sm font-semibold text-[#0b5946]"
          >
            Unduh Excel
          </a>
        </div>

        <div className="mt-3">
          {busy ? (
            <LoadingBar label="Menyiapkan laporan keuangan…" />
          ) : (
            <p role="status" className="text-sm text-[#68756f]">
              {message}
            </p>
          )}
        </div>
      </section>

      {busy && !data && (
        <div className="space-y-5 spmb-fade-in">
          <KpiSkeletonGrid count={4} />
          <TableSkeleton rows={5} columns={5} />
        </div>
      )}

      {data && (
        <>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Penerimaan terverifikasi', data.totals.verified],
              ['Menunggu verifikasi', data.totals.pending],
              ['Ditolak', data.totals.rejected],
              ['Dikoreksi/dibatalkan', data.totals.voided],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="rounded-2xl border border-[#e1e7de] bg-white p-4"
              >
                <p className="text-xs text-[#68756f]">{label}</p>
                <p className="mt-2 text-xl font-semibold text-[#17382f]">
                  {money(Number(value))}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
            <h2 className="font-semibold text-[#17382f]">
              Rincian per komponen
            </h2>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-[#68756f]">
                    <th className="py-2">Komponen</th>
                    <th>Terverifikasi</th>
                    <th>Menunggu</th>
                    <th>Ditolak</th>
                    <th>Dikoreksi</th>
                  </tr>
                </thead>

                <tbody>
                  {(
                    Object.entries(data.summary) as [
                      string,
                      Record<string, number>,
                    ][]
                  ).map(([key, values]) => (
                    <tr
                      key={key}
                      className="border-b border-[#edf0eb]"
                    >
                      <td className="py-3 font-semibold">
                        {names[key] || key}
                      </td>
                      <td>{money(values.VERIFIED)}</td>
                      <td>{money(values.PENDING_VERIFICATION)}</td>
                      <td>{money(values.REJECTED)}</td>
                      <td>{money(values.VOIDED)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
            <h2 className="font-semibold text-[#17382f]">
              Riwayat transaksi
            </h2>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead>
                  <tr className="border-b text-xs text-[#68756f]">
                    <th className="py-2">Tanggal</th>
                    <th>Pendaftar</th>
                    <th>Komponen</th>
                    <th>Nominal</th>
                    <th>Status</th>
                    <th>Kuitansi</th>
                  </tr>
                </thead>

                <tbody>
                  {data.rows.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-[#edf0eb]"
                    >
                      <td className="py-3">
                        {new Date(r.paidAt).toLocaleDateString('id-ID')}
                      </td>
                      <td>
                        <div className="font-semibold">
                          {r.applicantName}
                        </div>
                        <div className="text-xs text-[#68756f]">
                          {r.registrationNumber}
                        </div>
                      </td>
                      <td>{names[r.component] || r.component}</td>
                      <td>{money(r.amount)}</td>
                      <td>{statuses[r.status] || r.status}</td>
                      <td>{r.receiptNumber || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              onClick={() => window.print()}
              className="mt-4 rounded-lg border border-[#dce4dc] px-4 py-2 text-sm font-semibold"
            >
              Cetak laporan
            </button>
          </section>
        </>
      )}
    </div>
  );
}
