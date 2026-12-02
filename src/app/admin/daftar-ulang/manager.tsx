
'use client';

import { useEffect, useState } from 'react';

type Item = {
  id: string;
  registrationNumber: string;
  name: string;
  nisn: string | null;
  phone: string | null;
  status: string;
  paymentRequired: boolean;
  feeAmount: string;
  paymentStatus: string;
  paymentReference: string;
  paymentNotes: string;
  notes: string;
};

type ReRegistrationResponse = {
  items?: Item[];
  year?: string;
  error?: string;
};

const statuses: Record<string, string> = {
  NOT_STARTED: 'Belum dimulai',
  IN_PROGRESS: 'Dalam proses',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

function readSelectValue(id: string): string {
  const element = document.getElementById(id);
  return element instanceof HTMLSelectElement ? element.value : '';
}

function readInputValue(id: string): string {
  const element = document.getElementById(id);
  return element instanceof HTMLInputElement ? element.value : '';
}

function readInputChecked(id: string): boolean {
  const element = document.getElementById(id);
  return element instanceof HTMLInputElement ? element.checked : false;
}

function readTextareaValue(id: string): string {
  const element = document.getElementById(id);
  return element instanceof HTMLTextAreaElement ? element.value : '';
}

const payments: Record<string, string> = {
  NOT_REQUIRED: 'Tidak ada biaya',
  UNPAID: 'Belum dibayar',
  PENDING_VERIFICATION: 'Menunggu verifikasi',
  PAID: 'Lunas',
  REJECTED: 'Ditolak',
};

async function fetchReRegistrations(): Promise<ReRegistrationResponse> {
  const response = await fetch('/api/admin/re-registrations', {
    cache: 'no-store',
  });

  const result = (await response.json()) as ReRegistrationResponse;

  if (!response.ok) {
    throw new Error(result.error || 'Gagal memuat data');
  }

  return result;
}

export default function ReRegistrationManager() {
  const [items, setItems] = useState<Item[]>([]);
  const [year, setYear] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const result = await fetchReRegistrations();
    setItems(result.items || []);
    setYear(result.year || '');
  }

  useEffect(() => {
    let active = true;

    fetchReRegistrations()
      .then((result) => {
        if (!active) return;
        setItems(result.items || []);
        setYear(result.year || '');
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

  async function save(item: Item, patch: Partial<Item>) {
    setBusy(item.id);
    setMessage('');

    const next = { ...item, ...patch };

    try {
      const response = await fetch('/api/admin/re-registrations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registrationId: item.id,
          status: next.status,
          paymentRequired: next.paymentRequired,
          feeAmount: Number(next.feeAmount),
          paymentStatus: next.paymentStatus,
          paymentReference: next.paymentReference,
          paymentNotes: next.paymentNotes,
          notes: next.notes,
        }),
      });

      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || 'Gagal menyimpan');
      }

      setMessage('Perubahan tersimpan.');
      await load();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Terjadi kesalahan.',
      );
    } finally {
      setBusy('');
    }
  }

  return (
    <section className="space-y-4">
      {message && (
        <p
          role="status"
          className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900"
        >
          {message}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#073d32] p-5 text-white">
          <p className="text-xs text-white/70">Tahun pelajaran</p>
          <p className="mt-2 text-2xl font-semibold">
            {year || 'Belum aktif'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
          <p className="text-xs text-[#68756f]">Calon siswa diterima</p>
          <p className="mt-2 text-3xl font-semibold text-[#17382f]">
            {items.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#e1e7de] bg-white p-5">
          <p className="text-xs text-[#68756f]">Daftar ulang selesai</p>
          <p className="mt-2 text-3xl font-semibold text-[#17382f]">
            {items.filter((item) => item.status === 'COMPLETED').length}
          </p>
        </div>
      </div>

      {items.map((item) => (
        <article
          key={item.id}
          className="rounded-2xl border border-[#e1e7de] bg-white p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#a1843e]">
                {item.registrationNumber}
              </p>
              <h2 className="mt-1 text-lg font-semibold text-[#17382f]">
                {item.name}
              </h2>
              <p className="text-xs text-[#68756f]">
                NISN: {item.nisn || 'Tidak tersedia'} ·{' '}
                {item.phone || 'No. HP tidak tersedia'}
              </p>
            </div>

            <span className="rounded-full bg-[#eef4ed] px-3 py-1 text-xs font-semibold text-[#0b5946]">
              {statuses[item.status] || item.status}
            </span>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="text-sm font-medium text-[#42534a]">
              Status daftar ulang
              <select
                id={`status-${item.id}`}
                defaultValue={
                  item.status === 'NOT_STARTED'
                    ? 'IN_PROGRESS'
                    : item.status
                }
                className="mt-1 w-full rounded-xl border border-[#dce5da] p-2.5 text-sm"
              >
                {Object.entries(statuses)
                  .filter(([key]) => key !== 'NOT_STARTED')
                  .map(([key, value]) => (
                    <option key={key} value={key}>
                      {value}
                    </option>
                  ))}
              </select>
            </label>

            <label className="text-sm font-medium text-[#42534a]">
              Biaya daftar ulang (Rp)
              <input
                id={`fee-${item.id}`}
                type="number"
                min="0"
                defaultValue={item.feeAmount}
                className="mt-1 w-full rounded-xl border border-[#dce5da] p-2.5 text-sm"
              />
            </label>

            <label className="flex items-center gap-2 text-sm text-[#42534a]">
              <input
                id={`required-${item.id}`}
                type="checkbox"
                defaultChecked={item.paymentRequired}
              />
              Sekolah memberlakukan biaya daftar ulang
            </label>

            <label className="text-sm font-medium text-[#42534a]">
              Status pembayaran
              <select
                id={`payment-${item.id}`}
                defaultValue={item.paymentStatus}
                className="mt-1 w-full rounded-xl border border-[#dce5da] p-2.5 text-sm"
              >
                {Object.entries(payments).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-[#42534a]">
              Referensi pembayaran
              <input
                id={`reference-${item.id}`}
                defaultValue={item.paymentReference}
                placeholder="Nomor referensi jika ada"
                className="mt-1 w-full rounded-xl border border-[#dce5da] p-2.5 text-sm"
              />
            </label>

            <label className="text-sm font-medium text-[#42534a]">
              Catatan pembayaran
              <input
                id={`paymentNotes-${item.id}`}
                defaultValue={item.paymentNotes}
                className="mt-1 w-full rounded-xl border border-[#dce5da] p-2.5 text-sm"
              />
            </label>

            <label className="text-sm font-medium text-[#42534a] md:col-span-2">
              Catatan panitia
              <textarea
                id={`notes-${item.id}`}
                defaultValue={item.notes}
                rows={2}
                className="mt-1 w-full rounded-xl border border-[#dce5da] p-2.5 text-sm"
              />
            </label>
          </div>

          <button
            disabled={!!busy}
            onClick={() =>
              save(item, {
                status: readSelectValue(`status-${item.id}`),
                paymentRequired: readInputChecked(`required-${item.id}`),
                feeAmount: readInputValue(`fee-${item.id}`),
                paymentStatus: readSelectValue(`payment-${item.id}`),
                paymentReference: readInputValue(`reference-${item.id}`),
                paymentNotes: readInputValue(`paymentNotes-${item.id}`),
                notes: readTextareaValue(`notes-${item.id}`),
              })
            }
            className="mt-4 rounded-xl bg-[#073d32] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy === item.id ? 'Menyimpan…' : 'Simpan perubahan'}
          </button>
        </article>
      ))}

      {!items.length && (
        <div className="rounded-2xl border border-dashed border-[#cbd8ca] bg-white p-10 text-center text-sm text-[#68756f]">
          Belum ada calon siswa diterima yang hasilnya sudah diumumkan.
        </div>
      )}
    </section>
  );
}
