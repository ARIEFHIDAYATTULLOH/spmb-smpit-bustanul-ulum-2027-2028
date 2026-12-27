'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';

type DocumentItem = {
  type: string;
  label: string;
  status: string;
  reviewNotes: string | null;
};

type StatusResult = {
  registrationNumber: string;
  applicantName: string;
  academicYear: string;
  waveName: string;
  status: string;
  submittedAt: string | null;
  verifiedAt: string | null;
  documentSummary: {
    total: number;
    approved: number;
    pending: number;
    needsRevision: number;
    rejected: number;
  };
  documents: DocumentItem[];
  selectionPublished: boolean;
  selectionStatus: string | null;
  reRegistrationStatus: string | null;
};

const REGISTRATION_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draf',
  SUBMITTED: 'Terkirim — Menunggu Verifikasi',
  UNDER_REVIEW: 'Sedang Diverifikasi Panitia',
  NEEDS_REVISION: 'Perlu Perbaikan Dokumen',
  VERIFIED: 'Berkas Terverifikasi',
  IN_SELECTION: 'Dalam Proses Seleksi',
  ACCEPTED: 'Diterima',
  WAITLISTED: 'Cadangan',
  REJECTED: 'Belum Diterima',
  RE_REGISTERED: 'Sudah Daftar Ulang',
  WITHDRAWN: 'Mengundurkan Diri',
};

const DOCUMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Menunggu Pemeriksaan',
  APPROVED: 'Disetujui',
  NEEDS_REVISION: 'Perlu Perbaikan',
  REJECTED: 'Ditolak',
};

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  FAMILY_CARD: 'Kartu Keluarga',
  BIRTH_CERTIFICATE: 'Akta Kelahiran',
  PHOTO: 'Pas Foto',
  GRADUATION_CERTIFICATE: 'Ijazah / Surat Keterangan',
  SCHOOL_REPORT: 'Rapor',
  OTHER: 'Dokumen Lainnya',
};

export default function StatusLookup() {
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [result, setResult] = useState<StatusResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('/api/public/registration-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationNumber, accessCode }),
      });
      const data = (await response.json()) as StatusResult & { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Status pendaftaran tidak dapat diperiksa.');
      }
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memeriksa status.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-[#e1e7de] bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">
          PELACAKAN PENDAFTARAN
        </p>
        <h2 className="mt-2 text-xl font-semibold text-[#17382f]">
          Periksa status pendaftaran
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#718078]">
          Masukkan nomor pendaftaran dan kode akses yang Anda terima setelah mengirim formulir pendaftaran.
        </p>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-medium text-[#42534a]">
          Nomor pendaftaran
          <input
            required
            value={registrationNumber}
            onChange={(e) => setRegistrationNumber(e.target.value)}
            autoComplete="off"
            placeholder="SPMB2728-XXXXXXXX"
            className="mt-1 w-full rounded-xl border border-[#dce5da] p-3"
          />
        </label>

        <label className="block text-sm font-medium text-[#42534a]">
          Kode akses pendaftaran
          <input
            required
            type="password"
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value)}
            autoComplete="off"
            placeholder="Masukkan kode akses pendaftaran"
            className="mt-1 w-full rounded-xl border border-[#dce5da] p-3"
          />
        </label>

        <button
          disabled={loading || !registrationNumber.trim() || !accessCode.trim()}
          className="w-full rounded-xl bg-[#073d32] px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Memeriksa…' : 'Periksa status pendaftaran'}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-6 space-y-4 rounded-2xl border border-[#dce5da] bg-[#f7f9f5] p-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#68756f]">
              Calon siswa
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[#17382f]">
              {result.applicantName}
            </h3>
            <p className="mt-1 text-xs text-[#68756f]">
              {result.registrationNumber} · {result.waveName} ({result.academicYear})
            </p>
          </div>

          <div className="rounded-xl bg-[#073d32] px-4 py-3 text-center text-base font-bold text-white">
            {REGISTRATION_STATUS_LABELS[result.status] ?? result.status}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#e1e7de] bg-white p-3">
              <p className="text-xs text-[#68756f]">Ringkasan berkas</p>
              <p className="mt-1 text-sm font-semibold text-[#17382f]">
                {result.documentSummary.approved}/{result.documentSummary.total} disetujui
              </p>
              {result.documentSummary.needsRevision > 0 && (
                <p className="mt-1 text-xs text-amber-800">
                  {result.documentSummary.needsRevision} dokumen perlu perbaikan
                </p>
              )}
            </div>

            <div className="rounded-xl border border-[#e1e7de] bg-white p-3">
              <p className="text-xs text-[#68756f]">Status pengumuman</p>
              <p className="mt-1 text-sm font-semibold text-[#17382f]">
                {result.selectionPublished ? 'Sudah diumumkan' : 'Belum diumumkan'}
              </p>
            </div>
          </div>

          {result.documents.length > 0 && (
            <div className="rounded-xl border border-[#e1e7de] bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#68756f]">
                Status dokumen
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {result.documents.map((doc) => (
                  <li
                    key={doc.type}
                    className="flex flex-col gap-1 border-b border-[#edf1eb] pb-2 last:border-none last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#17382f]">
                        {DOCUMENT_TYPE_LABELS[doc.type] ?? doc.label}
                      </span>
                      <span className="text-xs font-semibold text-[#476157]">
                        {DOCUMENT_STATUS_LABELS[doc.status] ?? doc.status}
                      </span>
                    </div>
                    {doc.reviewNotes && (
                      <p className="text-xs text-[#68756f]">Catatan: {doc.reviewNotes}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            {result.selectionPublished && (
              <Link
                href="/hasil-seleksi"
                className="rounded-xl border border-[#073d32] px-4 py-2 text-xs font-semibold text-[#073d32]"
              >
                Lihat hasil seleksi
              </Link>
            )}
            {result.selectionStatus === 'ACCEPTED' && (
              <Link
                href="/daftar-ulang"
                className="rounded-xl bg-[#073d32] px-4 py-2 text-xs font-semibold text-white"
              >
                Lanjut ke daftar ulang
              </Link>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
