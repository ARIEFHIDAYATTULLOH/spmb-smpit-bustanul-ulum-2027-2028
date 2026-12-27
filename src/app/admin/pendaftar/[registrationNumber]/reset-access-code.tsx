'use client';

import { useState } from 'react';
import { Check, Copy, KeyRound, LoaderCircle, MessageCircle } from 'lucide-react';

function normalizeWhatsapp(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  else if (digits.startsWith('8')) digits = `62${digits}`;
  return digits.length >= 10 && digits.length <= 15 ? digits : null;
}

export default function ResetAccessCode({
  registrationNumber,
  applicantName,
  contactPhone,
}: {
  registrationNumber: string;
  applicantName: string;
  contactPhone?: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [issuedCode, setIssuedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleReset() {
    const confirmed = window.confirm(
      `Terbitkan ulang kode akses untuk ${applicantName} (${registrationNumber})? Kode akses lama akan langsung dinonaktifkan.`,
    );
    if (!confirmed) return;

    setBusy(true);
    setError('');
    try {
      const response = await fetch(
        `/api/admin/registrations/${encodeURIComponent(registrationNumber)}`,
        { method: 'POST' },
      );
      const data = (await response.json().catch(() => ({}))) as {
        accessCode?: string;
        error?: string;
      };
      if (!response.ok || !data.accessCode) {
        setError(data.error || 'Gagal menerbitkan ulang kode akses.');
        return;
      }
      setIssuedCode(data.accessCode);
    } catch {
      setError('Tidak dapat menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  async function copyCode() {
    if (!issuedCode) return;
    try {
      await navigator.clipboard.writeText(
        `Nomor Pendaftaran: ${registrationNumber}\nKode Akses Baru: ${issuedCode}`,
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Gagal menyalin otomatis. Salin kode secara manual.');
    }
  }

  const waDigits = normalizeWhatsapp(contactPhone);
  const waHref =
    issuedCode && waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
          `Assalamu'alaikum, berikut kode akses baru pendaftaran SPMB untuk ${applicantName}:\nNomor Pendaftaran: ${registrationNumber}\nKode Akses: ${issuedCode}\n\nGunakan di halaman Cek Status untuk memantau verifikasi atau mengunggah perbaikan berkas. Mohon jaga kerahasiaan kode ini.`,
        )}`
      : null;

  return (
    <section className="rounded-2xl border border-[#e1e7de] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-[#17382f]">Kode akses pendaftar</h3>
          <p className="mt-1 text-xs leading-5 text-[#68756f]">
            Jika orang tua/calon siswa lupa kode akses, terbitkan kode baru di sini. Kode lama otomatis tidak berlaku.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#073d32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5946] disabled:opacity-50"
        >
          {busy ? <LoaderCircle size={14} className="animate-spin" /> : <KeyRound size={14} />}
          {busy ? 'Membuat kode...' : 'Terbitkan ulang kode'}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      {issuedCode && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-xs font-semibold text-emerald-900">
            Kode akses baru (hanya tampil sekali — segera simpan atau kirim ke wali):
          </p>
          <p className="mt-2 break-all rounded-lg bg-white px-3 py-2 font-mono text-sm font-bold text-[#17382f]">
            {issuedCode}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Tersalin' : 'Salin nomor & kode'}
            </button>
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <MessageCircle size={13} /> Kirim via WhatsApp
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
