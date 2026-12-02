
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  MessageCircle,
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Copy,
} from 'lucide-react';

type Log = {
  id: string;
  templateKey: string;
  recipientName: string;
  recipientAddress: string;
  message: string;
  status: string;
  sentAt: string | null;
  createdAt: string;
  registration: {
    registrationNumber: string;
  };
  createdBy: {
    name: string;
  };
};

type LogsResponse = {
  logs?: Log[];
  error?: string;
};

type PrepareResponse = {
  whatsappUrl: string;
  log: {
    id: string;
  };
  error?: string;
};

type UpdateResponse = {
  error?: string;
};

const templateNames: Record<string, string> = {
  REGISTRATION_RECEIVED: 'Pendaftaran diterima',
  DOCUMENT_REVISION: 'Perbaikan dokumen',
  DOCUMENT_VERIFIED: 'Dokumen terverifikasi',
  SELECTION_RESULT: 'Pengumuman hasil seleksi',
  REREGISTRATION_REMINDER: 'Pengingat daftar ulang',
};

async function fetchLogs(): Promise<Log[]> {
  const response = await fetch('/api/admin/notifications', {
    cache: 'no-store',
  });

  const result = (await response.json()) as LogsResponse;

  if (!response.ok) {
    throw new Error(result.error || 'Gagal memuat riwayat.');
  }

  return result.logs || [];
}

export default function NotificationManager() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [templateKey, setTemplateKey] = useState(
    'REGISTRATION_RECEIVED'
  );
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [preparedId, setPreparedId] = useState('');

  const refresh = useCallback(async () => {
    try {
      const result = await fetchLogs();
      setLogs(result);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Gagal memuat riwayat.'
      );
    }
  }, []);

  useEffect(() => {
    let active = true;

    void fetchLogs()
      .then((result) => {
        if (active) {
          setLogs(result);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        setMessage(
          error instanceof Error
            ? error.message
            : 'Gagal memuat riwayat.'
        );
      });

    return () => {
      active = false;
    };
  }, []);

  async function prepare(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setBusy(true);
    setMessage('');
    setWhatsappUrl('');

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          registrationNumber,
          templateKey,
          notes,
        }),
      });

      const result = (await response.json()) as PrepareResponse;

      if (!response.ok) {
        setMessage(result.error || 'Gagal menyiapkan pesan.');
        return;
      }

      setWhatsappUrl(result.whatsappUrl);
      setPreparedId(result.log.id);

      setMessage(
        'Pesan berhasil disiapkan. Periksa isi pesan di WhatsApp sebelum mengirim.'
      );

      await refresh();
    } catch {
      setMessage('Tidak dapat menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  async function mark(
    status: 'SENT' | 'FAILED' | 'CANCELLED',
    id = preparedId
  ) {
    if (!id) return;

    const reason =
      status === 'FAILED'
        ? window.prompt('Alasan gagal (opsional):') || 'Tidak diketahui'
        : undefined;

    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id,
          status,
          failureReason: reason,
        }),
      });

      const result = (await response.json()) as UpdateResponse;

      setMessage(
        response.ok
          ? 'Status notifikasi diperbarui.'
          : result.error || 'Gagal memperbarui status.'
      );

      if (response.ok) {
        setPreparedId('');
        setWhatsappUrl('');
        await refresh();
      }
    } catch {
      setMessage('Tidak dapat menghubungi server.');
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f6f1] px-4 py-7 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#0b5946]"
        >
          <ArrowLeft size={16} />
          Kembali ke dashboard
        </Link>

        <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">
              BUILD 15 · KOMUNIKASI
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#17382f]">
              Notifikasi & Komunikasi Pendaftar
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-[#68756f]">
              Siapkan pesan WhatsApp berdasarkan data pendaftaran,
              lalu buka WhatsApp untuk pemeriksaan dan pengiriman manual.
            </p>
          </div>

          <button
            onClick={() => void refresh()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dce4dc] bg-white px-4 py-2.5 text-sm font-semibold text-[#17382f]"
          >
            <RefreshCw size={15} />
            Segarkan
          </button>
        </div>

        <section className="mt-6 grid gap-5 lg:grid-cols-[.9fr_1.1fr]">
          <form
            onSubmit={prepare}
            className="space-y-4 rounded-2xl border border-[#e1e7de] bg-white p-5"
          >
            <div className="flex items-center gap-2">
              <MessageCircle
                className="text-[#0b5946]"
                size={19}
              />
              <h2 className="font-semibold text-[#17382f]">
                Siapkan pesan WhatsApp
              </h2>
            </div>

            <label className="block text-sm font-medium text-[#34483f]">
              Nomor pendaftaran
              <input
                required
                value={registrationNumber}
                onChange={(e) =>
                  setRegistrationNumber(e.target.value)
                }
                placeholder="SPMB2728-..."
                className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-3"
              />
            </label>

            <label className="block text-sm font-medium text-[#34483f]">
              Jenis pesan
              <select
                value={templateKey}
                onChange={(e) => setTemplateKey(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#dce4dc] bg-white px-3 py-3"
              >
                {Object.entries(templateNames).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value}
                  </option>
                ))}
              </select>
            </label>

            {templateKey === 'DOCUMENT_REVISION' && (
              <label className="block text-sm font-medium text-[#34483f]">
                Catatan perbaikan
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Tuliskan dokumen yang perlu diperbaiki..."
                  className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-3"
                />
              </label>
            )}

            <button
              disabled={busy}
              className="w-full rounded-xl bg-[#073d32] px-4 py-3 font-semibold text-white disabled:opacity-50"
            >
              {busy ? 'Menyiapkan...' : 'Buat pesan WhatsApp'}
            </button>

            {message && (
              <p
                role="status"
                className="rounded-xl bg-[#f4f7f2] p-3 text-sm text-[#43534b]"
              >
                {message}
              </p>
            )}

            {whatsappUrl && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 font-semibold text-emerald-800"
                >
                  <ExternalLink size={16} />
                  Buka WhatsApp untuk mengirim
                </a>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void navigator.clipboard.writeText(whatsappUrl)
                    }
                    className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs font-semibold text-emerald-800"
                  >
                    <Copy size={13} className="mr-1 inline" />
                    Salin tautan
                  </button>

                  <button
                    type="button"
                    onClick={() => void mark('SENT')}
                    className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"
                  >
                    Tandai sudah dikirim
                  </button>

                  <button
                    type="button"
                    onClick={() => void mark('CANCELLED')}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
                  >
                    Batalkan
                  </button>
                </div>

                <p className="text-xs text-emerald-800">
                  Status hanya ditandai terkirim setelah petugas
                  benar-benar mengirim pesan di WhatsApp.
                </p>
              </div>
            )}
          </form>

          <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
            <h2 className="font-semibold text-[#17382f]">
              Template pesan tersedia
            </h2>

            <div className="mt-3 space-y-2">
              {Object.entries(templateNames).map(([key, value]) => (
                <div
                  key={key}
                  className="rounded-xl bg-[#f7f9f6] p-3"
                >
                  <p className="text-sm font-semibold text-[#34483f]">
                    {value}
                  </p>

                  <p className="mt-1 text-xs text-[#7a877e]">
                    {key === 'DOCUMENT_REVISION'
                      ? 'Menyampaikan catatan revisi berkas.'
                      : key === 'SELECTION_RESULT'
                        ? 'Memberi informasi bahwa hasil seleksi sudah diumumkan.'
                        : key === 'REREGISTRATION_REMINDER'
                          ? 'Pengingat proses daftar ulang.'
                          : key === 'DOCUMENT_VERIFIED'
                            ? 'Konfirmasi dokumen telah diverifikasi.'
                            : 'Konfirmasi pendaftaran diterima.'}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">
              <AlertCircle size={15} className="mr-1 inline" />
              Pengiriman otomatis/API WhatsApp belum diaktifkan.
              Sistem ini menyiapkan tautan WhatsApp dan menyimpan
              catatan aktivitas. Petugas harus memeriksa penerima
              dan isi pesan sebelum mengirim.
            </div>
          </section>
        </section>

        <section className="mt-6 rounded-2xl border border-[#e1e7de] bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-[#17382f]">
              Riwayat notifikasi
            </h2>

            <span className="text-xs text-[#7a877e]">
              100 aktivitas terbaru
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-[#e9eee7] text-xs uppercase text-[#7a877e]">
                <tr>
                  <th className="pb-3">Waktu</th>
                  <th className="pb-3">Pendaftar</th>
                  <th className="pb-3">Jenis pesan</th>
                  <th className="pb-3">Penerima</th>
                  <th className="pb-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-[#f0f2ee]"
                  >
                    <td className="py-3 text-xs text-[#68756f]">
                      {new Date(log.createdAt).toLocaleString('id-ID')}
                    </td>

                    <td className="py-3 font-medium text-[#34483f]">
                      {log.registration.registrationNumber}
                    </td>

                    <td className="py-3">
                      {templateNames[log.templateKey] || log.templateKey}
                    </td>

                    <td className="py-3 text-xs">
                      {log.recipientName}
                      <br />
                      <span className="text-[#849087]">
                        {log.recipientAddress}
                      </span>
                    </td>

                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          log.status === 'SENT'
                            ? 'bg-emerald-50 text-emerald-700'
                            : log.status === 'FAILED'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {log.status === 'SENT'
                          ? 'Terkirim'
                          : log.status === 'FAILED'
                            ? 'Gagal'
                            : log.status === 'CANCELLED'
                              ? 'Dibatalkan'
                              : 'Disiapkan'}
                      </span>
                    </td>
                  </tr>
                ))}

                {logs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-sm text-[#849087]"
                    >
                      Belum ada riwayat notifikasi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
