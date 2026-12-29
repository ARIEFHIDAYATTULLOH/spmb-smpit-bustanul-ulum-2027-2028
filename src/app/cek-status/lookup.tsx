'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Download, FileUp, LoaderCircle } from 'lucide-react';

type DocumentItem = {
  type: string;
  label: string;
  status: string;
  reviewNotes: string | null;
};

type DocumentRequirementItem = {
  type: string;
  label: string;
  description?: string | null;
  isRequired: boolean;
  maxSizeBytes: number;
  allowedMimeTypes: string[];
};

type StatusResult = {
  registrationNumber: string;
  applicantName: string;
  academicYear: string;
  waveName: string;
  status: string;
  submittedAt: string | null;
  verifiedAt: string | null;
  canUploadDocuments?: boolean;
  requirements?: DocumentRequirementItem[];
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

const DEFAULT_REQUIREMENTS: DocumentRequirementItem[] = [
  { type: 'FAMILY_CARD', label: 'Kartu Keluarga', isRequired: true, maxSizeBytes: 5242880, allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'] },
  { type: 'BIRTH_CERTIFICATE', label: 'Akta Kelahiran', isRequired: true, maxSizeBytes: 5242880, allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'] },
  { type: 'PHOTO', label: 'Pas Foto', isRequired: true, maxSizeBytes: 5242880, allowedMimeTypes: ['image/jpeg', 'image/png'] },
];

export default function StatusLookup() {
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [result, setResult] = useState<StatusResult | null>(null);
  const [error, setError] = useState('');
  const [uploadMessage, setUploadMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File | null>>({});

  async function fetchStatus(regNo: string, code: string) {
    const response = await fetch('/api/public/registration-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registrationNumber: regNo, accessCode: code }),
    });
    const data = (await response.json()) as StatusResult & { error?: string };
    if (!response.ok) {
      throw new Error(data.error || 'Status pendaftaran tidak dapat diperiksa.');
    }
    return data;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setUploadMessage('');
    setResult(null);

    try {
      const data = await fetchStatus(registrationNumber, accessCode);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memeriksa status.');
    } finally {
      setLoading(false);
    }
  }

  async function uploadRevision(type: string) {
    if (!result) return;
    const file = selectedFiles[type];
    if (!file) return;
    setUploadingType(type);
    setError('');
    setUploadMessage('');
    try {
      const form = new FormData();
      form.set('type', type);
      form.set('file', file);
      const response = await fetch(`/api/registrations/${encodeURIComponent(result.registrationNumber)}/documents`, {
        method: 'POST',
        headers: { 'x-registration-token': accessCode.trim() },
        body: form,
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Gagal mengunggah dokumen.');
      }
      setSelectedFiles((prev) => ({ ...prev, [type]: null }));
      const refreshed = await fetchStatus(result.registrationNumber, accessCode.trim());
      setResult(refreshed);
      setUploadMessage(`Dokumen ${DOCUMENT_TYPE_LABELS[type] ?? type} berhasil diunggah dan sedang menunggu pemeriksaan panitia.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah dokumen.');
    } finally {
      setUploadingType(null);
    }
  }

  async function downloadProofPdf() {
    if (!result) return;
    setDownloadingPdf(true);
    setError('');
    try {
      const response = await fetch('/api/public/registration-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registrationNumber: result.registrationNumber, accessCode: accessCode.trim() }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Gagal mengunduh kartu bukti pendaftaran.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bukti-pendaftaran-${result.registrationNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh kartu bukti pendaftaran.');
    } finally {
      setDownloadingPdf(false);
    }
  }

  const requirementList = result?.requirements?.length ? result.requirements : DEFAULT_REQUIREMENTS;
  const docMap = new Map((result?.documents ?? []).map((doc) => [doc.type, doc]));
  const combinedDocs = result
    ? [
        ...requirementList.map((req) => ({
          type: req.type,
          label: req.label,
          isRequired: req.isRequired,
          maxSizeBytes: req.maxSizeBytes,
          allowedMimeTypes: req.allowedMimeTypes,
          uploaded: docMap.get(req.type) ?? null,
        })),
        ...result.documents
          .filter((doc) => !requirementList.some((req) => req.type === doc.type))
          .map((doc) => ({
            type: doc.type,
            label: DOCUMENT_TYPE_LABELS[doc.type] ?? doc.label,
            isRequired: false,
            maxSizeBytes: 5242880,
            allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
            uploaded: doc,
          })),
      ]
    : [];

  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-[#e1e7de] bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#a1843e]">
          PELACAKAN PENDAFTARAN
        </p>
        <h2 className="mt-2 text-xl font-semibold text-[#17382f]">
          Periksa status &amp; lengkapi berkas
        </h2>
        <p className="mt-2 text-sm leading-6 text-[#718078]">
          Masukkan nomor pendaftaran dan kode akses untuk memantau verifikasi, mengunggah perbaikan dokumen, atau mengunduh kartu bukti pendaftaran.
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
            placeholder="Contoh: SPMB-XXXXXXXX"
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#073d32] px-5 py-3 font-semibold text-white transition hover:bg-[#0b5946] disabled:opacity-50"
        >
          {loading && <LoaderCircle size={17} className="animate-spin" />}
          {loading ? 'Memeriksa…' : 'Periksa status pendaftaran'}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          {error}
        </p>
      )}

      {uploadMessage && (
        <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
          {uploadMessage}
        </p>
      )}

      {result && (
        <div className="mt-6 space-y-4 rounded-2xl border border-[#dce5da] bg-[#f7f9f5] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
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
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={downloadProofPdf}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#073d32] bg-white px-3.5 py-2 text-xs font-semibold text-[#073d32] hover:bg-[#edf3ef] disabled:opacity-50"
            >
              {downloadingPdf ? <LoaderCircle size={14} className="animate-spin" /> : <Download size={14} />}
              Bukti PDF
            </button>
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

          {combinedDocs.length > 0 && (
            <div className="rounded-xl border border-[#e1e7de] bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#68756f]">
                Status &amp; unggah dokumen
              </p>
              <ul className="mt-3 space-y-3 text-sm">
                {combinedDocs.map((item) => {
                  const status = item.uploaded?.status ?? 'MISSING';
                  const canUploadThis =
                    Boolean(result.canUploadDocuments) &&
                    (status === 'MISSING' || status === 'NEEDS_REVISION' || status === 'REJECTED');
                  return (
                    <li
                      key={item.type}
                      className="flex flex-col gap-2 border-b border-[#edf1eb] pb-3 last:border-none last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#17382f]">
                          {item.label}
                          {item.isRequired ? <span className="ml-1 text-xs text-red-700">*</span> : null}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-800'
                              : status === 'NEEDS_REVISION' || status === 'REJECTED'
                                ? 'bg-amber-50 text-amber-900'
                                : status === 'PENDING'
                                  ? 'bg-blue-50 text-blue-800'
                                  : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {status === 'MISSING' ? 'Belum diunggah' : DOCUMENT_STATUS_LABELS[status] ?? status}
                        </span>
                      </div>

                      {item.uploaded?.reviewNotes && (
                        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                          Catatan panitia: {item.uploaded.reviewNotes}
                        </p>
                      )}

                      {canUploadThis && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="file"
                            accept={item.allowedMimeTypes.join(',')}
                            disabled={uploadingType === item.type}
                            onChange={(e) =>
                              setSelectedFiles((prev) => ({
                                ...prev,
                                [item.type]: e.target.files?.[0] ?? null,
                              }))
                            }
                            className="block max-w-full flex-1 text-xs text-[#68756f] file:mr-2 file:rounded-lg file:border-0 file:bg-[#edf0e9] file:px-2.5 py-1.5 file:text-xs file:font-semibold file:text-[#17382f]"
                          />
                          <button
                            type="button"
                            disabled={!selectedFiles[item.type] || uploadingType !== null}
                            onClick={() => uploadRevision(item.type)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#073d32] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                          >
                            {uploadingType === item.type ? (
                              <LoaderCircle size={13} className="animate-spin" />
                            ) : (
                              <FileUp size={13} />
                            )}
                            {status === 'MISSING' ? 'Unggah' : 'Unggah ulang'}
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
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
