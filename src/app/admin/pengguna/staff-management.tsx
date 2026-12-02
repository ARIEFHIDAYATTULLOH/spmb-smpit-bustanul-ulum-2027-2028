
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Users,
  ClipboardList,
  History,
  ShieldCheck,
  Plus,
  RefreshCw,
} from 'lucide-react';

type Permission = {
  module: string;
  level: string;
};

type Staff = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  modulePermissions: Permission[];
  sessions: {
    id: string;
    createdAt: string;
    expiresAt: string;
    ipAddress: string | null;
    userAgent: string | null;
  }[];
};

type Task = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  status: string;
  priority: number;
  dueAt: string | null;
  registrationNumber: string | null;
  assignee: {
    id: string;
    name: string;
  };
  creator: {
    id: string;
    name: string;
  };
};

type Activity = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  ipAddress: string | null;
  actor: {
    name: string;
    email: string;
  } | null;
};

type StaffOption = {
  id: string;
  name: string;
  role: string;
};

type StaffResponse = {
  users: Staff[];
  error?: string;
};

type TaskResponse = {
  tasks: Task[];
  staff: StaffOption[];
  error?: string;
};

type ActivityResponse = {
  logs: Activity[];
  error?: string;
};

const modules = [
  'DASHBOARD',
  'REGISTRATION',
  'VERIFICATION',
  'SELECTION',
  'RESULTS',
  'REREGISTRATION',
  'FINANCE',
  'REPORTS',
  'USERS',
  'TASKS',
  'AUDIT_LOG',
];

const moduleNames: Record<string, string> = {
  DASHBOARD: 'Dashboard',
  REGISTRATION: 'Pendaftaran',
  VERIFICATION: 'Verifikasi',
  SELECTION: 'Seleksi',
  RESULTS: 'Hasil seleksi',
  REREGISTRATION: 'Daftar ulang',
  FINANCE: 'Keuangan',
  REPORTS: 'Laporan',
  USERS: 'Pengguna',
  TASKS: 'Penugasan',
  AUDIT_LOG: 'Riwayat aktivitas',
};

const levels = ['NONE', 'VIEW', 'EDIT', 'APPROVE', 'MANAGE'];

const levelNames: Record<string, string> = {
  NONE: 'Tidak ada',
  VIEW: 'Lihat',
  EDIT: 'Edit',
  APPROVE: 'Setujui',
  MANAGE: 'Kelola',
};

const roleNames: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  VERIFIKATOR: 'Verifikator',
  PANITIA: 'Panitia',
};

const taskNames: Record<string, string> = {
  VERIFY_DOCUMENTS: 'Verifikasi dokumen',
  REVIEW_REGISTRATION: 'Tinjau pendaftaran',
  ENTER_SELECTION_SCORE: 'Input nilai seleksi',
  REVIEW_PAYMENT: 'Verifikasi pembayaran',
  PROCESS_REREGISTRATION: 'Proses daftar ulang',
  OTHER: 'Lainnya',
};

const statusNames: Record<string, string> = {
  OPEN: 'Terbuka',
  IN_PROGRESS: 'Dikerjakan',
  BLOCKED: 'Tertahan',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

async function fetchStaffData() {
  const [usersResponse, tasksResponse, activityResponse] =
    await Promise.all([
      fetch('/api/admin/staff', { cache: 'no-store' }),
      fetch('/api/admin/staff/tasks', { cache: 'no-store' }),
      fetch('/api/admin/staff/activity', { cache: 'no-store' }),
    ]);

  const [usersData, tasksData, activityData] = await Promise.all([
    usersResponse.json() as Promise<StaffResponse>,
    tasksResponse.json() as Promise<TaskResponse>,
    activityResponse.json() as Promise<ActivityResponse>,
  ]);

  if (!usersResponse.ok) {
    throw new Error(usersData.error || 'Gagal memuat akun.');
  }

  if (!tasksResponse.ok) {
    throw new Error(tasksData.error || 'Gagal memuat tugas.');
  }

  if (!activityResponse.ok) {
    throw new Error(activityData.error || 'Gagal memuat aktivitas.');
  }

  return {
    users: usersData.users,
    tasks: tasksData.tasks,
    staffOptions: tasksData.staff,
    activities: activityData.logs,
  };
}

export default function StaffManagement() {
  const [tab, setTab] = useState<'users' | 'tasks' | 'activity'>('users');

  const [users, setUsers] = useState<Staff[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('PANITIA');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskType, setTaskType] = useState('OTHER');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState('2');
  const [taskDue, setTaskDue] = useState('');
  const [taskRegistration, setTaskRegistration] = useState('');

  const applyStaffData = useCallback(
    (data: Awaited<ReturnType<typeof fetchStaffData>>) => {
      setUsers(data.users);
      setTasks(data.tasks);
      setStaffOptions(data.staffOptions);
      setActivities(data.activities);
    },
    []
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const data = await fetchStaffData();
      applyStaffData(data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan.'
      );
    } finally {
      setLoading(false);
    }
  }, [applyStaffData]);

  useEffect(() => {
    let active = true;

    void fetchStaffData()
      .then((data) => {
        if (active) {
          applyStaffData(data);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        setError(
          error instanceof Error
            ? error.message
            : 'Terjadi kesalahan.'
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
  }, [applyStaffData]);

  async function createUser(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage('');
    setError('');

    try {
      const response = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          permissions: modules.map((module) => ({
            module,
            level: module === 'DASHBOARD' ? 'VIEW' : 'NONE',
          })),
        }),
      });

      const result = (await response.json()) as {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(result.error || 'Gagal membuat akun.');
      }

      setMessage('Akun petugas berhasil dibuat.');
      setName('');
      setEmail('');
      setPassword('');

      await refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Gagal membuat akun.'
      );
    }
  }

  async function updateUser(
    id: string,
    payload: Record<string, unknown>
  ) {
    setError('');
    setMessage('');

    try {
      const response = await fetch(`/api/admin/staff/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = (await response.json()) as {
        error?: string;
        sessionsRevoked?: boolean;
      };

      if (!response.ok) {
        setError(result.error || 'Gagal memperbarui akun.');
        return;
      }

      setMessage(
        result.sessionsRevoked
          ? 'Perubahan disimpan. Sesi aktif akun telah dicabut.'
          : 'Perubahan akun berhasil disimpan.'
      );

      await refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    }
  }

  async function updatePermission(
    user: Staff,
    module: string,
    level: string
  ) {
    const current = new Map(
      user.modulePermissions.map((permission) => [
        permission.module,
        permission.level,
      ])
    );

    current.set(module, level);

    await updateUser(user.id, {
      permissions: modules.map((item) => ({
        module: item,
        level: current.get(item) || 'NONE',
      })),
    });
  }

  async function createTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setMessage('');

    try {
      const response = await fetch('/api/admin/staff/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: taskTitle,
          description: taskDescription,
          type: taskType,
          assignedToId: taskAssignee,
          priority: Number(taskPriority),
          dueAt: taskDue
            ? new Date(taskDue).toISOString()
            : undefined,
          registrationNumber: taskRegistration || undefined,
        }),
      });

      const result = (await response.json()) as {
        error?: string;
      };

      if (!response.ok) {
        setError(result.error || 'Gagal membuat tugas.');
        return;
      }

      setMessage('Tugas berhasil ditugaskan.');
      setTaskTitle('');
      setTaskDescription('');
      setTaskRegistration('');
      setTaskDue('');

      await refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    }
  }

  async function updateTask(id: string, status: string) {
    try {
      const response = await fetch(`/api/admin/staff/tasks/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      const result = (await response.json()) as {
        error?: string;
      };

      if (!response.ok) {
        setError(result.error || 'Gagal mengubah status.');
        return;
      }

      setMessage('Status tugas berhasil diperbarui.');
      await refresh();
    } catch {
      setError('Tidak dapat menghubungi server.');
    }
  }

  return (
    <main className="min-h-screen bg-[#f3f6f1] px-4 py-7 sm:px-6">
      <div className="mx-auto max-w-7xl">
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
              BUILD 13 · ADMINISTRASI
            </p>

            <h1 className="mt-1 text-2xl font-bold text-[#17382f]">
              Manajemen Pengguna & Hak Akses
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-[#68756f]">
              Kelola akun petugas, kewenangan per modul, pekerjaan tim,
              dan jejak aktivitas.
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

        {message && (
          <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              { id: 'users', label: 'Akun & hak akses', icon: Users },
              { id: 'tasks', label: 'Penugasan', icon: ClipboardList },
              { id: 'activity', label: 'Riwayat aktivitas', icon: History },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
                tab === item.id
                  ? 'bg-[#073d32] text-white'
                  : 'border border-[#dce4dc] bg-white text-[#43534b]'
              }`}
            >
              <item.icon size={16} />
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-6 rounded-2xl bg-white p-8 text-sm text-[#68756f]">
            Memuat data...
          </div>
        ) : (
          <>
            {tab === 'users' && (
              <div className="mt-5 grid gap-5 xl:grid-cols-[360px_1fr]">
                <section className="h-fit rounded-2xl border border-[#e1e7de] bg-white p-5">
                  <div className="flex items-center gap-2">
                    <Plus size={18} className="text-[#a1843e]" />
                    <h2 className="font-semibold text-[#17382f]">
                      Buat akun petugas
                    </h2>
                  </div>

                  <form
                    onSubmit={createUser}
                    className="mt-4 space-y-3"
                  >
                    <label className="block text-xs font-semibold text-[#53635a]">
                      Nama lengkap
                      <input
                        required
                        minLength={2}
                        maxLength={100}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Email
                      <input
                        required
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Kata sandi awal
                      <input
                        required
                        minLength={12}
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      />
                      <span className="mt-1 block font-normal text-[#7a877f]">
                        Minimal 12 karakter. Sampaikan secara aman kepada petugas.
                      </span>
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Peran
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      >
                        <option value="PANITIA">Panitia</option>
                        <option value="VERIFIKATOR">Verifikator</option>
                        <option value="ADMIN">Administrator</option>
                      </select>
                    </label>

                    <button className="w-full rounded-xl bg-[#073d32] px-4 py-3 text-sm font-semibold text-white">
                      Buat akun
                    </button>
                  </form>

                  <p className="mt-3 text-xs leading-5 text-[#7a877f]">
                    Akun baru memperoleh akses Dashboard saja. Hak akses
                    modul lainnya harus diberikan di daftar akun.
                  </p>
                </section>

                <section className="space-y-4">
                  {users.map((user) => (
                    <article
                      key={user.id}
                      className="rounded-2xl border border-[#e1e7de] bg-white p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-[#17382f]">
                              {user.name}
                            </h3>

                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                user.isActive
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {user.isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </div>

                          <p className="mt-1 text-sm text-[#68756f]">
                            {user.email} · {roleNames[user.role] || user.role}
                          </p>

                          <p className="mt-1 text-xs text-[#849087]">
                            {user.sessions.length} sesi aktif · Dibuat{' '}
                            {new Date(user.createdAt).toLocaleDateString('id-ID')}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() =>
                              void updateUser(user.id, {
                                isActive: !user.isActive,
                              })
                            }
                            className="rounded-lg border border-[#dce4dc] px-3 py-2 text-xs font-semibold text-[#43534b]"
                          >
                            {user.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>

                          <button
                            onClick={() => {
                              const next = window.prompt(
                                'Masukkan kata sandi baru (minimal 12 karakter).'
                              );

                              if (next) {
                                if (next.length < 12) {
                                  setError(
                                    'Kata sandi baru minimal 12 karakter.'
                                  );
                                  return;
                                }

                                void updateUser(user.id, {
                                  password: next,
                                });
                              }
                            }}
                            className="rounded-lg border border-[#dce4dc] px-3 py-2 text-xs font-semibold text-[#43534b]"
                          >
                            Reset sandi
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-[#edf0eb] pt-4">
                        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#68756f]">
                          <ShieldCheck size={14} />
                          Hak akses modul
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {modules
                            .filter(
                              (module) =>
                                module !== 'USERS' &&
                                module !== 'AUDIT_LOG'
                            )
                            .map((module) => {
                              const value =
                                user.modulePermissions.find(
                                  (permission) =>
                                    permission.module === module
                                )?.level || 'NONE';

                              return (
                                <label
                                  key={module}
                                  className="flex items-center justify-between gap-2 rounded-lg bg-[#f7f9f6] px-3 py-2 text-xs"
                                >
                                  <span className="font-medium text-[#53635a]">
                                    {moduleNames[module]}
                                  </span>

                                  <select
                                    value={value}
                                    onChange={(e) =>
                                      void updatePermission(
                                        user,
                                        module,
                                        e.target.value
                                      )
                                    }
                                    className="max-w-[112px] rounded-md border border-[#dce4dc] bg-white px-2 py-1.5 text-xs"
                                  >
                                    <option value="NONE">Tidak ada</option>

                                    {levels.slice(1).map((level) => (
                                      <option key={level} value={level}>
                                        {levelNames[level]}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              );
                            })}
                        </div>

                        <p className="mt-2 text-[11px] text-[#89948d]">
                          Administrator dan Super Admin memiliki akses penuh.
                          Hak akses modul ini menjadi dasar pengaturan lanjutan;
                          penerapan pada seluruh endpoint modul lama dilakukan bertahap.
                        </p>
                      </div>
                    </article>
                  ))}

                  {users.length === 0 && (
                    <div className="rounded-2xl bg-white p-8 text-sm text-[#68756f]">
                      Belum ada akun.
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === 'tasks' && (
              <div className="mt-5 grid gap-5 xl:grid-cols-[360px_1fr]">
                <section className="h-fit rounded-2xl border border-[#e1e7de] bg-white p-5">
                  <h2 className="font-semibold text-[#17382f]">
                    Buat penugasan
                  </h2>

                  <form
                    onSubmit={createTask}
                    className="mt-4 space-y-3"
                  >
                    <label className="block text-xs font-semibold text-[#53635a]">
                      Judul tugas
                      <input
                        required
                        minLength={3}
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Jenis tugas
                      <select
                        value={taskType}
                        onChange={(e) => setTaskType(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      >
                        {Object.entries(taskNames).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Petugas
                      <select
                        required
                        value={taskAssignee}
                        onChange={(e) => setTaskAssignee(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      >
                        <option value="">Pilih petugas</option>
                        {staffOptions.map((staff) => (
                          <option key={staff.id} value={staff.id}>
                            {staff.name} · {roleNames[staff.role] || staff.role}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Prioritas
                      <select
                        value={taskPriority}
                        onChange={(e) => setTaskPriority(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      >
                        <option value="1">Tinggi</option>
                        <option value="2">Normal</option>
                        <option value="3">Rendah</option>
                      </select>
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Tenggat waktu
                      <input
                        type="datetime-local"
                        value={taskDue}
                        onChange={(e) => setTaskDue(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Nomor pendaftaran (opsional)
                      <input
                        value={taskRegistration}
                        onChange={(e) =>
                          setTaskRegistration(e.target.value)
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      />
                    </label>

                    <label className="block text-xs font-semibold text-[#53635a]">
                      Keterangan
                      <textarea
                        rows={3}
                        value={taskDescription}
                        onChange={(e) =>
                          setTaskDescription(e.target.value)
                        }
                        className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3 py-2.5 text-sm"
                      />
                    </label>

                    <button className="w-full rounded-xl bg-[#073d32] px-4 py-3 text-sm font-semibold text-white">
                      Tugaskan
                    </button>
                  </form>
                </section>

                <section className="space-y-3">
                  {tasks.map((task) => (
                    <article
                      key={task.id}
                      className="rounded-2xl border border-[#e1e7de] bg-white p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-[#17382f]">
                            {task.title}
                          </h3>

                          <p className="mt-1 text-xs text-[#68756f]">
                            {taskNames[task.type] || task.type} · Petugas:{' '}
                            {task.assignee.name} · Dibuat: {task.creator.name}
                          </p>

                          {task.registrationNumber && (
                            <p className="mt-1 text-xs text-[#68756f]">
                              Pendaftar: {task.registrationNumber}
                            </p>
                          )}

                          {task.dueAt && (
                            <p className="mt-1 text-xs text-[#68756f]">
                              Tenggat:{' '}
                              {new Date(task.dueAt).toLocaleString('id-ID')}
                            </p>
                          )}

                          {task.description && (
                            <p className="mt-2 text-sm text-[#53635a]">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <span className="rounded-full bg-[#f3f6f1] px-3 py-1 text-xs font-semibold text-[#53635a]">
                          {statusNames[task.status] || task.status}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {[
                          'OPEN',
                          'IN_PROGRESS',
                          'BLOCKED',
                          'COMPLETED',
                          'CANCELLED',
                        ].map((status) => (
                          <button
                            key={status}
                            onClick={() =>
                              void updateTask(task.id, status)
                            }
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                              task.status === status
                                ? 'border-[#0b5946] bg-[#eaf2ed] text-[#0b5946]'
                                : 'border-[#e1e7de] text-[#68756f]'
                            }`}
                          >
                            {statusNames[status]}
                          </button>
                        ))}
                      </div>
                    </article>
                  ))}

                  {tasks.length === 0 && (
                    <div className="rounded-2xl bg-white p-8 text-sm text-[#68756f]">
                      Belum ada tugas yang tercatat.
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === 'activity' && (
              <section className="mt-5 overflow-hidden rounded-2xl border border-[#e1e7de] bg-white">
                <div className="border-b border-[#edf0eb] p-5">
                  <h2 className="font-semibold text-[#17382f]">
                    Jejak aktivitas sistem
                  </h2>

                  <p className="mt-1 text-xs text-[#68756f]">
                    100 aktivitas terakhir. Catatan audit bersifat append-only
                    melalui aplikasi.
                  </p>
                </div>

                <div className="divide-y divide-[#edf0eb]">
                  {activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex flex-wrap items-start justify-between gap-3 p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#17382f]">
                          {activity.action}
                        </p>

                        <p className="mt-1 text-xs text-[#68756f]">
                          {activity.actor?.name || 'Sistem'} ·{' '}
                          {activity.entityType}
                          {activity.entityId
                            ? ` · ${activity.entityId}`
                            : ''}
                        </p>

                        <p className="mt-1 text-[11px] text-[#89948d]">
                          IP: {activity.ipAddress || 'Tidak tersedia'}
                        </p>
                      </div>

                      <time className="text-xs text-[#68756f]">
                        {new Date(activity.createdAt).toLocaleString('id-ID')}
                      </time>
                    </div>
                  ))}

                  {activities.length === 0 && (
                    <p className="p-8 text-sm text-[#68756f]">
                      Belum ada aktivitas tercatat.
                    </p>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
