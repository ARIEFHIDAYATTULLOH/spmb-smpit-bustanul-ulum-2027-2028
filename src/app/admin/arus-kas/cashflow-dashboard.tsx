
'use client';

import { useEffect, useRef, useState } from 'react';

type Payload = {
  range: { from: string; to: string; timezone: string };
  totals: {
    inflow: number;
    reversals: number;
    net: number;
    pendingAmount: number;
    pendingCount: number;
    rejectedAmount: number;
    rejectedCount: number;
    ledgerEntries: number;
    legacyVerifiedWithoutLedger: number;
  };
  byComponent: Record<
    string,
    { inflow: number; reversals: number; net: number; pending: number }
  >;
  trend: Array<{
    date: string;
    inflow: number;
    reversals: number;
    net: number;
  }>;
  monthlyTrend: Array<{
    month: string;
    inflow: number;
    reversals: number;
    net: number;
  }>;
  recentEntries: Array<{
    id: string;
    paymentId: string;
    component: string;
    eventType: string;
    amount: number;
    reference: string | null;
    createdAt: string;
  }>;
};

const money = (value: number) =>
  `Rp${Number(value || 0).toLocaleString('id-ID', {
    maximumFractionDigits: 0,
  })}`;

const today = () =>
  new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);

const firstDay = () => `${today().slice(0, 4)}-01-01`;

async function fetchCashflow(from: string, to: string): Promise<Payload> {
  const response = await fetch(
    `/api/admin/finance/cashflow?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
    { cache: 'no-store' },
  );

  const result = (await response.json()) as Payload & { error?: string };

  if (!response.ok) {
    throw new Error(result.error || 'Gagal memuat arus kas.');
  }

  return result as Payload;
}

export default function CashflowDashboard() {
  const [from, setFrom] = useState(firstDay());
  const [to, setTo] = useState(today());
  const [data, setData] = useState<Payload | null>(null);
  const [message, setMessage] = useState('Memuat arus kas…');
  const [busy, setBusy] = useState(false);

  const initialRange = useRef({ from, to });

  async function load() {
    setBusy(true);
    setMessage('Memuat arus kas…');

    try {
      const result = await fetchCashflow(from, to);
      setData(result);
      setMessage('Data diperbarui.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Terjadi kesalahan.',
      );
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let active = true;

    fetchCashflow(initialRange.current.from, initialRange.current.to)
      .then((result) => {
        if (!active) return;
        setData(result);
        setMessage('Data diperbarui.');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMessage(
          error instanceof Error ? error.message : 'Terjadi kesalahan.',
        );
      });

    return () => {
      active = false;
    };
  }, []);

  return <div className="space-y-5">
    <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e1e7de] bg-white p-4">
      <label className="text-xs font-medium text-[#68756f]">
        Dari tanggal
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="mt-1 block rounded-lg border px-3 py-2 text-sm text-[#17382f]"
        />
      </label>
      <label className="text-xs font-medium text-[#68756f]">
        Sampai tanggal
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="mt-1 block rounded-lg border px-3 py-2 text-sm text-[#17382f]"
        />
      </label>
      <button
        disabled={busy}
        onClick={load}
        className="rounded-lg bg-[#073d32] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {busy ? 'Memuat…' : 'Terapkan filter'}
      </button>
      <span role="status" className="text-xs text-[#68756f]">
        {message}
      </span>
    </section>

    {data && <>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Pemasukan ledger', data.totals.inflow],
          ['Pembatalan / reversal', data.totals.reversals],
          ['Arus kas bersih', data.totals.net],
          ['Menunggu verifikasi', data.totals.pendingAmount],
        ].map(([label, value]) => (
          <article
            key={String(label)}
            className="rounded-2xl border border-[#e1e7de] bg-white p-5"
          >
            <p className="text-xs font-medium text-[#68756f]">{label}</p>
            <p className="mt-2 text-xl font-bold text-[#17382f]">
              {money(Number(value))}
            </p>
          </article>
        ))}
      </section>

      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-[#17382f]">Rincian per komponen</h2>
            <p className="mt-1 text-xs text-[#68756f]">
              Periode {data.range.from} sampai {data.range.to} · WIB
            </p>
          </div>
          <span className="text-xs text-[#68756f]">
            {data.totals.ledgerEntries} entri ledger
          </span>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-[#68756f]">
                <th className="pb-3">Komponen</th>
                <th className="pb-3 text-right">Pemasukan</th>
                <th className="pb-3 text-right">Reversal</th>
                <th className="pb-3 text-right">Bersih</th>
                <th className="pb-3 text-right">Pending</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(data.byComponent).map(([name, row]) => (
                <tr key={name} className="border-b border-[#edf1eb]">
                  <td className="py-3 font-semibold text-[#17382f]">
                    {name === 'BUILDING' ? 'Bangunan' : name}
                  </td>
                  <td className="py-3 text-right">{money(row.inflow)}</td>
                  <td className="py-3 text-right">{money(row.reversals)}</td>
                  <td className="py-3 text-right font-semibold">{money(row.net)}</td>
                  <td className="py-3 text-right">{money(row.pending)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
        <h2 className="font-semibold text-[#17382f]">Tren bulanan</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-[#68756f]">
                <th className="pb-2">Bulan</th>
                <th className="pb-2 text-right">Masuk</th>
                <th className="pb-2 text-right">Reversal</th>
                <th className="pb-2 text-right">Bersih</th>
              </tr>
            </thead>
            <tbody>
              {data.monthlyTrend.length ? (
                data.monthlyTrend.map((row) => (
                  <tr key={row.month} className="border-t border-[#edf1eb]">
                    <td className="py-2">{row.month}</td>
                    <td className="py-2 text-right">{money(row.inflow)}</td>
                    <td className="py-2 text-right">{money(row.reversals)}</td>
                    <td className="py-2 text-right font-semibold">{money(row.net)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-[#68756f]">
                    Belum ada data bulanan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
        <h2 className="font-semibold text-[#17382f]">Tren harian</h2>
        <p className="mt-1 text-xs text-[#68756f]">
          Tampilan tabel untuk menjaga nilai tetap terbaca pada semua perangkat.
        </p>
        <div className="mt-4 max-h-80 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white text-xs text-[#68756f]">
              <tr>
                <th className="pb-2">Tanggal</th>
                <th className="pb-2 text-right">Masuk</th>
                <th className="pb-2 text-right">Reversal</th>
                <th className="pb-2 text-right">Bersih</th>
              </tr>
            </thead>
            <tbody>
              {data.trend.length ? (
                data.trend.map((row) => (
                  <tr key={row.date} className="border-t border-[#edf1eb]">
                    <td className="py-2">{row.date}</td>
                    <td className="py-2 text-right">{money(row.inflow)}</td>
                    <td className="py-2 text-right">{money(row.reversals)}</td>
                    <td className="py-2 text-right font-semibold">{money(row.net)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-5 text-center text-sm text-[#68756f]">
                    Belum ada aktivitas ledger pada periode ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <article className="rounded-xl bg-white p-4">
          <p className="text-xs text-[#68756f]">Transaksi pending</p>
          <p className="mt-1 text-lg font-bold text-[#17382f]">
            {data.totals.pendingCount}
          </p>
        </article>
        <article className="rounded-xl bg-white p-4">
          <p className="text-xs text-[#68756f]">Pembayaran ditolak</p>
          <p className="mt-1 text-lg font-bold text-[#17382f]">
            {data.totals.rejectedCount} · {money(data.totals.rejectedAmount)}
          </p>
        </article>
        <article className="rounded-xl bg-white p-4">
          <p className="text-xs text-[#68756f]">Pembayaran historis tanpa ledger</p>
          <p className="mt-1 text-lg font-bold text-amber-700">
            {data.totals.legacyVerifiedWithoutLedger}
          </p>
        </article>
      </section>

      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
        <h2 className="font-semibold text-[#17382f]">Aktivitas ledger terbaru</h2>
        <div className="mt-3 space-y-2">
          {data.recentEntries.length ? (
            data.recentEntries.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf1eb] py-2 text-sm"
              >
                <div>
                  <p className="font-medium text-[#17382f]">
                    {row.eventType} · {row.component}
                  </p>
                  <p className="text-xs text-[#68756f]">
                    {new Date(row.createdAt).toLocaleString('id-ID', {
                      timeZone: 'Asia/Jakarta',
                    })} · {row.reference || row.paymentId}
                  </p>
                </div>
                <p
                  className={`font-semibold ${
                    row.amount < 0 ? 'text-rose-700' : 'text-[#0b5946]'
                  }`}
                >
                  {money(row.amount)}
                </p>
              </div>
            ))
          ) : (
            <p className="py-4 text-sm text-[#68756f]">
              Belum ada catatan ledger.
            </p>
          )}
        </div>
      </section>
    </>}
  </div>;
}
