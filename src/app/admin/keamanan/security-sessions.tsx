
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, ShieldCheck, LogOut } from 'lucide-react';

type Session = {
  id: string;
  userId: string;
  createdAt: string;
  lastSeenAt: string | null;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  user: {
    name: string;
    email: string;
    role: string;
  };
};

type SessionsResponse = {
  sessions?: Session[];
  currentSessionId?: string | null;
  error?: string;
};

async function fetchSessions(): Promise<{
  sessions: Session[];
  currentSessionId: string | null;
}> {
  const response = await fetch('/api/admin/security/sessions', {
    cache: 'no-store',
  });

  const result = (await response.json()) as SessionsResponse;

  if (!response.ok) {
    throw new Error(result.error || 'Gagal memuat sesi.');
  }

  return {
    sessions: result.sessions || [],
    currentSessionId: result.currentSessionId || null,
  };
}

export default function SecuritySessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await fetchSessions();

      setSessions(result.sessions);
      setCurrentSessionId(result.currentSessionId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchSessions()
      .then((result) => {
        if (!active) return;

        setSessions(result.sessions);
        setCurrentSessionId(result.currentSessionId);
      })
      .catch((err: unknown) => {
        if (!active) return;

        setError(
          err instanceof Error ? err.message : 'Terjadi kesalahan.',
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  async function revoke(sessionId: string) {
    if (
      !window.confirm(
        'Cabut sesi ini? Pengguna harus login kembali pada perangkat tersebut.',
      )
    ) {
      return;
    }

    setBusy(sessionId);
    setError('');

    try {
      const response = await fetch('/api/admin/security/sessions', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId }),
      });

      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || 'Gagal mencabut sesi.');
      }

      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Terjadi kesalahan.',
      );
    } finally {
      setBusy('');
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

        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#a1843e]">
              BUILD 17 · SECURITY
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#17382f]">
              Keamanan Sesi Pengguna
            </h1>

            <p className="mt-2 text-sm text-[#68756f]">
              Pantau sesi aktif dan cabut akses perangkat yang tidak dikenal.
            </p>
          </div>

          <button
            onClick={() => void refresh()}
            disabled={loading || !!busy}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dce4dc] bg-white px-4 py-2.5 text-sm font-semibold text-[#17382f] disabled:opacity-50"
          >
            <RefreshCw size={15} />
            Segarkan
          </button>
        </div>

        <div className="mt-6 rounded-2xl border border-[#dce4dc] bg-white p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-1 text-[#0b5946]" />

            <div>
              <h2 className="font-semibold text-[#17382f]">
                Kebijakan sesi
              </h2>

              <p className="mt-1 text-sm text-[#68756f]">
                Masa berlaku maksimum 8 jam. Sesi otomatis tidak berlaku
                setelah 30 menit tanpa aktivitas. Aktivitas terakhir
                diperbarui berkala.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-5 overflow-hidden rounded-2xl border border-[#dce4dc] bg-white">
          <div className="border-b border-[#e8ede7] px-5 py-4">
            <h2 className="font-semibold text-[#17382f]">
              Sesi aktif (maks. 100)
            </h2>
          </div>

          {loading ? (
            <p className="p-5 text-sm text-[#68756f]">
              Memuat sesi...
            </p>
          ) : sessions.length === 0 ? (
            <p className="p-5 text-sm text-[#68756f]">
              Tidak ada sesi aktif.
            </p>
          ) : (
            <div className="divide-y divide-[#edf1ec]">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#17382f]">
                      {session.user.name}{' '}
                      <span className="text-xs font-normal text-[#68756f]">
                        ({session.user.role})
                      </span>
                    </p>

                    <p className="text-sm text-[#68756f]">
                      {session.user.email}
                    </p>

                    <p className="mt-1 text-xs text-[#68756f]">
                      IP: {session.ipAddress || 'Tidak tersedia'} · Login:{' '}
                      {new Date(session.createdAt).toLocaleString('id-ID')}
                    </p>

                    <p className="text-xs text-[#68756f]">
                      Aktif terakhir:{' '}
                      {new Date(
                        session.lastSeenAt || session.createdAt,
                      ).toLocaleString('id-ID')}{' '}
                      · Berakhir:{' '}
                      {new Date(session.expiresAt).toLocaleString('id-ID')}
                    </p>

                    <p className="mt-1 truncate text-xs text-[#8a958e]">
                      {session.userAgent || 'Perangkat tidak diketahui'}
                    </p>
                  </div>

                  <button
                    disabled={
                      busy === session.id ||
                      currentSessionId === session.id ||
                      !!busy
                    }
                    onClick={() => void revoke(session.id)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
                  >
                    <LogOut size={15} />

                    {currentSessionId === session.id
                      ? 'Sesi saat ini'
                      : busy === session.id
                        ? 'Memproses...'
                        : 'Cabut sesi'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
