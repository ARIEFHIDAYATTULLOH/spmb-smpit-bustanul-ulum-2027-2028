
'use client';

import { useEffect, useMemo, useState } from 'react';
import { KpiSkeletonGrid, LoadingBar, TableSkeleton } from '@/components/loading-skeleton';

type Year = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
};

type Wave = {
  id: string;
  code: string;
  name: string;
  status: string;
};

type CountMap = Record<string, number>;

type PayCell = {
  amount: number;
  count: number;
};

type Stats = {
  years: Year[];
  waves: Wave[];
  totalRegistrations: number;
  quota: number | null;
  registration: CountMap;
  documents: CountMap;
  selection: CountMap;
  acceptedPublished: number;
  verifiedRevenue: number;
  paymentSummary: Record<string, Record<string, PayCell>>;
  wavesSummary: {
    id: string;
    name: string;
    quota: number | null;
    registrations: number;
  }[];
  monthlyRegistrations: {
    month: string;
    count: number;
  }[];
  recentRegistrations: {
    registrationNumber: string;
    status: string;
    submittedAt: string;
    applicant: { fullName: string };
    wave: { name: string };
  }[];
  recentPayments: {
    amount: number;
    component: string;
    status: string;
    paidAt: string;
    receiptNumber: string | null;
    registrationNumber: string;
    applicantName: string;
  }[];
};

type DashboardResponse = Stats & {
  filters?: {
    academicYearId?: string | null;
  };
};

const money = (n: number) =>
  `Rp ${Number(n || 0).toLocaleString('id-ID')}`;

const regNames: Record<string, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Dikirim',
  UNDER_REVIEW: 'Ditinjau',
  NEEDS_REVISION: 'Perlu revisi',
  VERIFIED: 'Terverifikasi',
  IN_SELECTION: 'Dalam seleksi',
  ACCEPTED: 'Diterima',
  WAITLISTED: 'Daftar tunggu',
  REJECTED: 'Ditolak',
  RE_REGISTERED: 'Daftar ulang',
  WITHDRAWN: 'Mengundurkan diri',
};

const selNames: Record<string, string> = {
  ACCEPTED: 'Diterima',
  WAITLISTED: 'Daftar tunggu',
  NOT_ACCEPTED: 'Tidak diterima',
  UNDECIDED: 'Belum diputuskan',
};

const payNames: Record<string, string> = {
  SPP: 'SPP',
  BUILDING: 'Bangunan',
  PANGKAL: 'Pangkal',
};

const docNames: Record<string, string> = {
  PENDING: 'Menunggu',
  APPROVED: 'Disetujui',
  NEEDS_REVISION: 'Perlu revisi',
  REJECTED: 'Ditolak',
  VOIDED: 'Tidak berlaku',
};

const statusNames: Record<string, string> = {
  VERIFIED: 'Terverifikasi',
  PENDING_VERIFICATION: 'Menunggu',
  REJECTED: 'Ditolak',
  VOIDED: 'Dikoreksi',
};

async function fetchDashboard(
  params: string,
): Promise<DashboardResponse> {
  const response = await fetch(`/api/admin/dashboard?${params}`, {
    cache: 'no-store',
  });

  const result = (await response.json()) as DashboardResponse & {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(result.error || 'Dashboard gagal dimuat.');
  }

  return result;
}

export default function DashboardAnalytics() {
  const [academicYearId, setYear] = useState('');
  const [waveId, setWave] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [data, setData] = useState<Stats | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const params = useMemo(() => {
    const p = new URLSearchParams();

    if (academicYearId) p.set('academicYearId', academicYearId);
    if (waveId) p.set('waveId', waveId);
    if (from) p.set('from', from);
    if (to) p.set('to', to);

    return p.toString();
  }, [academicYearId, waveId, from, to]);

  useEffect(() => {
    let active = true;

    Promise.resolve().then(async () => {
      if (!active) return;

      setBusy(true);
      setError('');

      try {
        const result = await fetchDashboard(params);

        if (!active) return;

        setData(result);

        const currentFilters = new URLSearchParams(params);

        if (
          !currentFilters.has('academicYearId') &&
          result.filters?.academicYearId
        ) {
          setYear(result.filters.academicYearId);
        }
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan.',
        );

        setData(null);
      } finally {
        if (active) {
          setBusy(false);
        }
      }
    });

    return () => {
      active = false;
    };
  }, [params]);

  function exportFile(type: 'xlsx' | 'pdf') {
    const link = document.createElement('a');

    link.href = `/api/admin/dashboard/export/${type}?${params}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const maxMonth = Math.max(
    1,
    ...(data?.monthlyRegistrations || []).map((x) => x.count),
  );

  const regTotal = data?.totalRegistrations || 0;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-[#17382f]">
              Filter dashboard
            </h2>
            <p className="mt-1 text-xs text-[#68756f]">
              Semua tanggal menggunakan waktu Indonesia Barat (WIB).
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => exportFile('xlsx')}
              disabled={!data || busy}
              className="rounded-lg border border-[#dce4dc] px-3 py-2 text-xs font-semibold text-[#17382f] disabled:opacity-50"
            >
              Ekspor Excel
            </button>

            <button
              onClick={() => exportFile('pdf')}
              disabled={!data || busy}
              className="rounded-lg bg-[#073d32] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              Ekspor PDF
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs text-[#68756f]">
            Tahun pelajaran
            <select
              value={academicYearId}
              onChange={(e) => {
                setYear(e.target.value);
                setWave('');
              }}
              className="mt-1 w-full rounded-lg border border-[#dce4dc] bg-white px-3 py-2.5 text-sm text-[#17382f]"
            >
              <option value="">Semua tahun</option>
              {data?.years.map((y) => (
                <option key={y.id} value={y.id}>
                  {y.code}{y.isActive ? ' (Aktif)' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-[#68756f]">
            Gelombang
            <select
              value={waveId}
              onChange={(e) => setWave(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#dce4dc] bg-white px-3 py-2.5 text-sm text-[#17382f]"
            >
              <option value="">Semua gelombang</option>
              {data?.waves.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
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
              className="mt-1 w-full rounded-lg border border-[#dce4dc] px-3 py-2.5 text-sm"
            />
          </label>

          <label className="text-xs text-[#68756f]">
            Sampai tanggal
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#dce4dc] px-3 py-2.5 text-sm"
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {busy && (
          <div className="mt-3">
            <LoadingBar label="Memuat statistik…" />
          </div>
        )}
      </section>

      {busy && !data && (
        <div className="space-y-5 spmb-fade-in">
          <KpiSkeletonGrid count={4} />
          <TableSkeleton rows={4} columns={4} />
        </div>
      )}

      {data && (
        <>
          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Total pendaftar', regTotal.toLocaleString('id-ID')],
              [
                'Kuota tahun pelajaran',
                data.quota === null
                  ? 'Belum ditetapkan'
                  : data.quota.toLocaleString('id-ID'),
              ],
              [
                'Diterima',
                Number(data.selection.ACCEPTED || 0).toLocaleString('id-ID'),
              ],
              ['Penerimaan terverifikasi', money(data.verifiedRevenue)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-[#e1e7de] bg-white p-5"
              >
                <p className="text-xs text-[#68756f]">{label}</p>
                <p className="mt-2 text-2xl font-semibold text-[#17382f]">
                  {value}
                </p>
              </div>
            ))}
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
              <h3 className="font-semibold text-[#17382f]">
                Status pendaftaran
              </h3>

              <div className="mt-4 space-y-3">
                {Object.entries(data.registration).length ? (
                  Object.entries(data.registration).map(([key, count]) => (
                    <div key={key}>
                      <div className="mb-1 flex justify-between gap-3 text-xs">
                        <span>{regNames[key] || key}</span>
                        <b>{count}</b>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-[#edf1eb]">
                        <div
                          className="h-full rounded-full bg-[#0b5946]"
                          style={{
                            width: `${regTotal ? (count / regTotal) * 100 : 0}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-[#68756f]">
                    Belum ada data pendaftaran.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
              <h3 className="font-semibold text-[#17382f]">
                Hasil seleksi
              </h3>

              <div className="mt-4 grid grid-cols-2 gap-3">
                {Object.entries(selNames).map(([key, label]) => (
                  <div key={key} className="rounded-xl bg-[#f5f7f3] p-3">
                    <p className="text-xs text-[#68756f]">{label}</p>
                    <p className="mt-1 text-xl font-semibold text-[#17382f]">
                      {data.selection[key] || 0}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-xs text-[#68756f]">
                Pengumuman diterbitkan: {data.acceptedPublished} hasil
                diterima yang sudah dipublikasikan.
              </p>
            </div>
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
              <h3 className="font-semibold text-[#17382f]">
                Pendaftar per gelombang
              </h3>

              <div className="mt-4 space-y-4">
                {data.wavesSummary.length ? (
                  data.wavesSummary.map((w) => (
                    <div key={w.id}>
                      <div className="mb-1 flex justify-between gap-3 text-xs">
                        <span>{w.name}</span>
                        <b>
                          {w.registrations}
                          {w.quota !== null ? ` / ${w.quota}` : ''}
                        </b>
                      </div>

                      <div className="h-3 overflow-hidden rounded-full bg-[#edf1eb]">
                        <div
                          className="h-full rounded-full bg-[#b69a55]"
                          style={{
                            width: `${
                              w.quota
                                ? Math.min(
                                    100,
                                    (w.registrations / w.quota) * 100,
                                  )
                                : Math.min(
                                    100,
                                    (w.registrations /
                                      Math.max(
                                        1,
                                        ...data.wavesSummary.map(
                                          (x) => x.registrations,
                                        ),
                                      )) *
                                      100,
                                  )
                            }%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-[#68756f]">
                    Belum ada gelombang.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
              <h3 className="font-semibold text-[#17382f]">
                Tren pendaftaran bulanan
              </h3>

              <div className="mt-4 flex h-40 items-end gap-2 overflow-x-auto border-b border-[#e1e7de] pb-1">
                {data.monthlyRegistrations.length ? (
                  data.monthlyRegistrations.map((m) => (
                    <div
                      key={m.month}
                      className="flex h-full min-w-8 flex-1 flex-col items-center justify-end gap-1"
                    >
                      <span className="text-[10px] text-[#68756f]">
                        {m.count}
                      </span>

                      <div
                        title={`${m.month}: ${m.count}`}
                        className="w-full rounded-t bg-[#0b5946]"
                        style={{
                          height: `${Math.max(
                            3,
                            (m.count / maxMonth) * 110,
                          )}px`,
                        }}
                      />

                      <span className="text-[9px] text-[#68756f]">
                        {m.month.slice(5)}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="self-center text-sm text-[#68756f]">
                    Belum ada data tren.
                  </p>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
            <h3 className="font-semibold text-[#17382f]">
              Status dokumen
            </h3>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Object.entries(docNames).map(([key, label]) => (
                <div key={key} className="rounded-xl bg-[#f5f7f3] p-3">
                  <p className="text-xs text-[#68756f]">{label}</p>
                  <p className="mt-1 text-xl font-semibold">
                    {data.documents[key] || 0}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
            <h3 className="font-semibold text-[#17382f]">
              Penerimaan keuangan per komponen
            </h3>

            <p className="mt-1 text-xs text-[#68756f]">
              Hanya transaksi terverifikasi dihitung sebagai penerimaan.
            </p>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              {Object.entries(payNames).map(([key, label]) => {
                const cells = data.paymentSummary[key] || {};

                return (
                  <div key={key} className="rounded-xl bg-[#f5f7f3] p-4">
                    <p className="text-sm font-semibold text-[#17382f]">
                      {label}
                    </p>

                    <p className="mt-2 text-xl font-semibold text-[#0b5946]">
                      {money(cells.VERIFIED?.amount || 0)}
                    </p>

                    <p className="text-xs text-[#68756f]">
                      {cells.VERIFIED?.count || 0} transaksi terverifikasi
                    </p>

                    <div className="mt-3 space-y-1 text-xs text-[#68756f]">
                      {Object.entries(statusNames).map(([s, n]) => (
                        <div key={s} className="flex justify-between">
                          <span>{n}</span>
                          <span>
                            {cells[s]?.count || 0} ·{' '}
                            {money(cells[s]?.amount || 0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="grid gap-4 xl:grid-cols-2">
            <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
              <h3 className="font-semibold text-[#17382f]">
                Pendaftar terbaru
              </h3>

              <div className="mt-3 divide-y divide-[#edf1eb]">
                {data.recentRegistrations.length ? (
                  data.recentRegistrations.map((r) => (
                    <div key={r.registrationNumber} className="py-3">
                      <div className="flex justify-between gap-3 text-sm">
                        <b>{r.applicant.fullName}</b>
                        <span className="text-xs text-[#68756f]">
                          {regNames[r.status] || r.status}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-[#68756f]">
                        {r.registrationNumber} · {r.wave.name} ·{' '}
                        {new Date(r.submittedAt).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="py-3 text-sm text-[#68756f]">
                    Belum ada pendaftar.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
              <h3 className="font-semibold text-[#17382f]">
                Pembayaran terbaru
              </h3>

              <div className="mt-3 divide-y divide-[#edf1eb]">
                {data.recentPayments.length ? (
                  data.recentPayments.map((p, i) => (
                    <div
                      key={`${p.registrationNumber}-${p.paidAt}-${i}`}
                      className="py-3"
                    >
                      <div className="flex justify-between gap-3 text-sm">
                        <b>{p.applicantName}</b>
                        <b>{money(p.amount)}</b>
                      </div>

                      <p className="mt-1 text-xs text-[#68756f]">
                        {p.registrationNumber} ·{' '}
                        {payNames[p.component] || p.component} ·{' '}
                        {statusNames[p.status] || p.status}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="py-3 text-sm text-[#68756f]">
                    Belum ada transaksi.
                  </p>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
