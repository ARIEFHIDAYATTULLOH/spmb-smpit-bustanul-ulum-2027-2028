'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FormEvent, useState } from 'react';
import {
  Activity,
  Archive,
  Award,
  BarChart3,
  Bell,
  ClipboardList,
  CreditCard,
  DatabaseBackup,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  Sliders,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';

type StaffUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

type NavItem = {
  href: string;
  label: string;
  roles: string[];
  icon: React.ComponentType<{ size?: number; className?: string }>;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const ALL_ROLES = ['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR', 'PANITIA'];
const VERIFY_ROLES = ['SUPER_ADMIN', 'ADMIN', 'VERIFIKATOR'];
const FINANCE_ROLES = ['SUPER_ADMIN', 'ADMIN', 'PANITIA'];
const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN'];
const SUPER_ONLY = ['SUPER_ADMIN'];

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrator',
  ADMIN: 'Administrator',
  VERIFIKATOR: 'Verifikator',
  PANITIA: 'Panitia',
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Utama',
    items: [
      { href: '/admin/dashboard', label: 'Dashboard', roles: ALL_ROLES, icon: LayoutDashboard },
      { href: '/admin/pendaftar', label: 'Pendaftar', roles: VERIFY_ROLES, icon: Users },
      { href: '/admin/arsip', label: 'Arsip Dokumen', roles: VERIFY_ROLES, icon: Archive },
      { href: '/admin/notifikasi', label: 'Notifikasi WA', roles: ALL_ROLES, icon: Bell },
    ],
  },
  {
    title: 'Seleksi & Daftar Ulang',
    items: [
      { href: '/admin/seleksi', label: 'Penilaian Seleksi', roles: VERIFY_ROLES, icon: ClipboardList },
      { href: '/admin/hasil-seleksi', label: 'Hasil & Pengumuman', roles: ADMIN_ROLES, icon: Award },
      { href: '/admin/daftar-ulang', label: 'Daftar Ulang', roles: FINANCE_ROLES, icon: UserCheck },
    ],
  },
  {
    title: 'Keuangan',
    items: [
      { href: '/admin/keuangan', label: 'Master Tarif', roles: FINANCE_ROLES, icon: Sliders },
      { href: '/admin/pembayaran', label: 'Pembayaran', roles: FINANCE_ROLES, icon: CreditCard },
      { href: '/admin/arus-kas', label: 'Arus Kas', roles: FINANCE_ROLES, icon: Wallet },
      { href: '/admin/laporan-keuangan', label: 'Laporan Keuangan', roles: FINANCE_ROLES, icon: FileSpreadsheet },
    ],
  },
  {
    title: 'Sistem & Keamanan',
    items: [
      { href: '/admin/pengaturan', label: 'Pengaturan SPMB', roles: ADMIN_ROLES, icon: Settings },
      { href: '/admin/backup', label: 'Backup & R2', roles: SUPER_ONLY, icon: DatabaseBackup },
      { href: '/admin/pengguna', label: 'Pengguna & Tugas', roles: SUPER_ONLY, icon: BarChart3 },
      { href: '/admin/keamanan', label: 'Keamanan Sesi', roles: SUPER_ONLY, icon: Shield },
      { href: '/admin/aktivitas', label: 'Audit Aktivitas', roles: ADMIN_ROLES, icon: Activity },
    ],
  },
];

export default function AdminShell({
  user,
  academicYearCode,
  children,
}: {
  user: StaffUser;
  academicYearCode: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (pathname === '/admin' || pathname === '/admin/forbidden') {
    return <>{children}</>;
  }

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(user.role)),
  })).filter((group) => group.items.length > 0);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.assign('/admin');
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordStatus(null);
    if (newPassword.length < 12) {
      setPasswordStatus({ type: 'error', text: 'Kata sandi baru minimal 12 karakter.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: 'error', text: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }
    setSavingPassword(true);
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!response.ok) {
        setPasswordStatus({ type: 'error', text: data.error || 'Gagal memperbarui kata sandi.' });
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordStatus({
        type: 'success',
        text: data.message || 'Kata sandi berhasil diperbarui. Sesi perangkat lain telah dicabut.',
      });
    } catch {
      setPasswordStatus({ type: 'error', text: 'Tidak dapat menghubungi server.' });
    } finally {
      setSavingPassword(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#062f28] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <Link href="/admin/dashboard" onClick={() => setMobileOpen(false)} className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[.22em] text-[#d8bd76]">
            SPMB {academicYearCode}
          </p>
          <p className="mt-0.5 truncate text-sm font-semibold text-white">Portal Panitia</p>
        </Link>
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <nav aria-label="Menu panitia" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 text-[10px] font-bold uppercase tracking-[.18em] text-white/45">
              {group.title}
            </p>
            <ul className="mt-2 space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== '/admin/dashboard' && pathname.startsWith(`${item.href}/`));
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                        active
                          ? 'bg-[#d8bd76] font-semibold text-[#062f28]'
                          : 'text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon size={15} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-white/5 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-white">{user.name}</p>
          <p className="truncate text-[11px] text-white/60">{ROLE_LABELS[user.role] ?? user.role}</p>
        </div>
        <div className="mt-3 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setPasswordStatus(null);
              setPasswordModalOpen(true);
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <KeyRound size={14} /> Ganti kata sandi
          </button>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
          >
            <ExternalLink size={14} /> Lihat website publik
          </Link>
          <button
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 hover:text-white disabled:opacity-50"
          >
            <LogOut size={14} /> {signingOut ? 'Keluar...' : 'Keluar'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f3f6f1] lg:flex">
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 max-w-[85vw] shadow-2xl">{sidebarContent}</div>
          <button
            type="button"
            aria-label="Tutup latar menu"
            onClick={() => setMobileOpen(false)}
            className="flex-1 bg-black/50"
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[#e1e7de] bg-white px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#dce4dc] px-3 py-2 text-xs font-semibold text-[#17382f]"
          >
            <Menu size={16} /> Menu Panitia
          </button>
          <span className="text-xs font-bold uppercase tracking-wider text-[#a1843e]">
            SPMB {academicYearCode}
          </span>
        </div>
        <div className="min-w-0 flex-1">{children}</div>
      </div>

      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#e1e7de] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#17382f]">Ganti kata sandi</h2>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setPasswordModalOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <p className="mt-1 text-xs leading-5 text-[#68756f]">
              Gunakan minimal 12 karakter. Setelah diperbarui, sesi login Anda di perangkat lain akan otomatis dicabut.
            </p>
            <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-[#42534a]">
                Kata sandi saat ini
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-[#42534a]">
                Kata sandi baru (minimal 12 karakter)
                <input
                  type="password"
                  required
                  minLength={12}
                  maxLength={200}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                />
              </label>
              <label className="block text-xs font-semibold text-[#42534a]">
                Ulangi kata sandi baru
                <input
                  type="password"
                  required
                  minLength={12}
                  maxLength={200}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                />
              </label>
              {passwordStatus && (
                <p
                  role={passwordStatus.type === 'error' ? 'alert' : 'status'}
                  className={`rounded-xl p-3 text-xs ${
                    passwordStatus.type === 'error'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {passwordStatus.text}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="rounded-xl border border-[#dce4dc] px-4 py-2 text-xs font-semibold text-[#52635a]"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="rounded-xl bg-[#073d32] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0b5946] disabled:opacity-50"
                >
                  {savingPassword ? 'Menyimpan...' : 'Simpan kata sandi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
