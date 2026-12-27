
'use client';

import { useCallback, useEffect, useState } from 'react';

type Site = {
  schoolName: string;
  schoolShortName: string;
  schoolAddress: string;
  schoolPhone: string;
  schoolWhatsapp: string;
  schoolEmail: string;
  website: string;
  headmasterName: string;
  schoolLogoUrl: string;
  schoolVision: string;
  schoolMission: string;
  publicNotice: string;
};

type Year = {
  id?: string;
  code: string;
  name: string;
  quotaTotal: number | null;
  isActive: boolean;
};

type Wave = {
  id?: string;
  code: string;
  name: string;
  description: string | null;
  startsAt: string | null;
  endsAt: string | null;
  quota: number | null;
  status: 'DRAFT' | 'SCHEDULED' | 'OPEN' | 'CLOSED' | 'ARCHIVED';
  sortOrder: number;
};

type Requirement = {
  id?: string;
  type: string;
  label: string;
  description: string | null;
  isRequired: boolean;
  maxSizeBytes: number;
  allowedMimeTypes: string[];
  sortOrder: number;
  isActive: boolean;
};

type Announcement = {
  id?: string;
  title: string;
  content: string;
  isPublished: boolean;
};

type AutoBackupInfo = {
  attempted?: boolean;
  created?: boolean;
  previousAcademicYear?: string | null;
  key?: string;
  sizeBytes?: number;
  note?: string;
};

type ConfigResponse = {
  site?: Partial<Site>;
  academicYear?: Year;
  academicYears?: Year[];
  waves?: Wave[];
  requirements?: Requirement[];
  announcements?: Announcement[];
  autoBackup?: AutoBackupInfo;
  error?: string;
};

function currentFallbackYearCode(): string {
  const y = new Date().getFullYear();
  return `${y}/${y + 1}`;
}

function nextYearCodeFrom(code?: string): string {
  const match = code?.trim().match(/^(\d{4})\/(\d{4})$/);
  if (match) return `${Number(match[1]) + 1}/${Number(match[2]) + 1}`;
  const y = new Date().getFullYear() + 1;
  return `${y}/${y + 1}`;
}

const emptySite: Site = {
  schoolName: 'SMP IT Bustanul Ulum',
  schoolShortName: 'SMP IT Bustanul Ulum',
  schoolAddress: '',
  schoolPhone: '',
  schoolWhatsapp: '',
  schoolEmail: '',
  website: '',
  headmasterName: '',
  schoolLogoUrl: '',
  schoolVision: '',
  schoolMission: '',
  publicNotice: '',
};

const fallbackCode = currentFallbackYearCode();
const emptyYear: Year = {
  code: fallbackCode,
  name: `Tahun Pelajaran ${fallbackCode}`,
  quotaTotal: null,
  isActive: true,
};

const defaultRequirements: Requirement[] = [
  {
    type: 'FAMILY_CARD',
    label: 'Kartu Keluarga',
    description: 'Unggah kartu keluarga yang masih berlaku.',
    isRequired: true,
    maxSizeBytes: 5242880,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    sortOrder: 1,
    isActive: true,
  },
  {
    type: 'BIRTH_CERTIFICATE',
    label: 'Akta Kelahiran',
    description: 'Unggah akta kelahiran calon murid.',
    isRequired: true,
    maxSizeBytes: 5242880,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    sortOrder: 2,
    isActive: true,
  },
  {
    type: 'PHOTO',
    label: 'Pas Foto',
    description: 'Pas foto calon murid.',
    isRequired: true,
    maxSizeBytes: 5242880,
    allowedMimeTypes: ['image/jpeg', 'image/png'],
    sortOrder: 3,
    isActive: true,
  },
  {
    type: 'GRADUATION_CERTIFICATE',
    label: 'Ijazah / Surat Keterangan Lulus',
    description: 'Dapat dilengkapi sesuai ketentuan sekolah.',
    isRequired: false,
    maxSizeBytes: 5242880,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    sortOrder: 4,
    isActive: true,
  },
  {
    type: 'SCHOOL_REPORT',
    label: 'Rapor',
    description: 'Dokumen rapor dari sekolah sebelumnya.',
    isRequired: false,
    maxSizeBytes: 5242880,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    sortOrder: 5,
    isActive: true,
  },
  {
    type: 'OTHER',
    label: 'Dokumen Tambahan',
    description: 'Dokumen tambahan sesuai permintaan panitia.',
    isRequired: false,
    maxSizeBytes: 5242880,
    allowedMimeTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    sortOrder: 6,
    isActive: false,
  },
];

const newWave = (): Wave => ({
  code: `GELOMBANG-${Date.now().toString().slice(-4)}`,
  name: 'Gelombang Pendaftaran Baru',
  description: '',
  startsAt: null,
  endsAt: null,
  quota: null,
  status: 'DRAFT',
  sortOrder: 1,
});

const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const labelClass = 'mb-1 block text-xs font-semibold text-slate-600';

function dateInput(value: string | null): string {
  if (!value) return '';

  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function dateIso(value: string | null): string | null {
  return value ? new Date(value).toISOString() : null;
}

async function fetchSystemConfig(academicYearId?: string): Promise<ConfigResponse> {
  const query = academicYearId ? `?academicYearId=${encodeURIComponent(academicYearId)}` : '';
  const response = await fetch(`/api/admin/system-config${query}`, {
    cache: 'no-store',
  });

  const data = (await response.json()) as ConfigResponse;

  if (!response.ok) {
    throw new Error(data.error ?? 'Gagal memuat konfigurasi.');
  }

  return data;
}

export function SystemConfigManager() {
  const [site, setSite] = useState<Site>(emptySite);
  const [year, setYear] = useState<Year>(emptyYear);
  const [years, setYears] = useState<Year[]>([]);
  const [waves, setWaves] = useState<Wave[]>([]);
  const [requirements, setRequirements] =
    useState<Requirement[]>(defaultRequirements);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [tab, setTab] = useState('school');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [newYear, setNewYear] = useState(false);

  const applyConfig = useCallback((data: ConfigResponse) => {
    setSite({ ...emptySite, ...data.site });

    if (data.academicYear) {
      setYear(data.academicYear);
    }

    setYears(data.academicYears ?? []);

    setWaves(
      (data.waves ?? []).map((wave) => ({
        ...wave,
        startsAt: wave.startsAt ? dateInput(wave.startsAt) : null,
        endsAt: wave.endsAt ? dateInput(wave.endsAt) : null,
      }))
    );

    setRequirements(
      data.requirements?.length
        ? data.requirements
        : defaultRequirements
    );

    setAnnouncements(data.announcements ?? []);
  }, []);

  const refresh = useCallback(async (academicYearId?: string) => {
    setLoading(true);
    setError('');

    try {
      const data = await fetchSystemConfig(academicYearId);
      applyConfig(data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Gagal memuat konfigurasi.'
      );
    } finally {
      setLoading(false);
    }
  }, [applyConfig]);

  useEffect(() => {
    let active = true;

    void fetchSystemConfig()
      .then((data) => {
        if (active) {
          applyConfig(data);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        setError(
          error instanceof Error
            ? error.message
            : 'Gagal memuat konfigurasi.'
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
  }, [applyConfig]);

  async function save() {
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const payload = {
        site,
        academicYear: year,
        waves: waves.map((wave) => ({
          ...wave,
          startsAt: dateIso(wave.startsAt),
          endsAt: dateIso(wave.endsAt),
        })),
        requirements,
        announcements,
      };

      const response = await fetch('/api/admin/system-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as ConfigResponse;

      if (!response.ok) {
        throw new Error(data.error ?? 'Konfigurasi gagal disimpan.');
      }

      if (data.autoBackup?.created) {
        setMessage(
          `Konfigurasi berhasil disimpan. Data tahun ajaran ${data.autoBackup.previousAcademicYear ?? 'sebelumnya'} otomatis dibackup ke Cloudflare R2 (${data.autoBackup.key}).`,
        );
      } else if (data.autoBackup?.attempted && data.autoBackup.note) {
        setMessage(`Konfigurasi berhasil disimpan. ${data.autoBackup.note}`);
      } else {
        setMessage('Konfigurasi berhasil disimpan.');
      }
      setNewYear(false);

      await refresh();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Konfigurasi gagal disimpan.'
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-6 text-sm text-slate-500">
        Memuat konfigurasi...
      </div>
    );
  }

  const tabs = [
    ['school', 'Identitas sekolah'],
    ['year', 'Tahun pelajaran'],
    ['waves', 'Gelombang'],
    ['docs', 'Persyaratan'],
    ['announcements', 'Pengumuman'],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 rounded-xl border bg-white p-2">
        {tabs.map(([id, title]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-lg px-3 py-2 text-sm font-medium ${
              tab === id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {title}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {tab === 'school' && (
        <section className="grid gap-4 rounded-xl border bg-white p-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <h2 className="text-lg font-bold">
              Identitas dan kontak sekolah
            </h2>
            <p className="text-sm text-slate-500">
              Informasi ini menjadi sumber konfigurasi identitas publik SPMB.
            </p>
          </div>

          {(
            [
              ['schoolName', 'Nama resmi sekolah'],
              ['schoolShortName', 'Nama singkat'],
              ['schoolAddress', 'Alamat sekolah'],
              ['schoolPhone', 'Nomor telepon'],
              ['schoolWhatsapp', 'Nomor WhatsApp panitia (mis. 0812...)'],
              ['schoolEmail', 'Email resmi'],
              ['website', 'Website sekolah'],
              ['headmasterName', 'Nama kepala sekolah'],
              ['schoolLogoUrl', 'URL logo sekolah (https://... atau /logo.png)'],
            ] as const
          ).map(([key, title]) => (
            <label key={key}>
              <span className={labelClass}>{title}</span>
              <input
                className={inputClass}
                value={site[key]}
                onChange={(e) =>
                  setSite({ ...site, [key]: e.target.value })
                }
              />
            </label>
          ))}

          <label className="md:col-span-2">
            <span className={labelClass}>Visi sekolah (tampil di halaman Profil)</span>
            <textarea
              rows={3}
              className={inputClass}
              value={site.schoolVision}
              onChange={(e) =>
                setSite({ ...site, schoolVision: e.target.value })
              }
            />
          </label>

          <label className="md:col-span-2">
            <span className={labelClass}>
              Misi sekolah (tulis satu poin per baris)
            </span>
            <textarea
              rows={4}
              className={inputClass}
              value={site.schoolMission}
              onChange={(e) =>
                setSite({ ...site, schoolMission: e.target.value })
              }
            />
          </label>

          <label className="md:col-span-2">
            <span className={labelClass}>
              Informasi penting untuk pengunjung (banner beranda)
            </span>
            <textarea
              rows={3}
              className={inputClass}
              value={site.publicNotice}
              onChange={(e) =>
                setSite({ ...site, publicNotice: e.target.value })
              }
            />
          </label>
        </section>
      )}

      {tab === 'year' && (
        <section className="space-y-4 rounded-xl border bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">
                Tahun pelajaran aktif
              </h2>
              <p className="text-sm text-slate-500">
                Satu tahun pelajaran aktif digunakan sebagai konteks pendaftaran.
              </p>
            </div>

            <button
              className="rounded-lg border px-3 py-2 text-sm font-semibold"
              onClick={() => {
                const suggested = nextYearCodeFrom(year.code);
                setNewYear(true);
                setYear({
                  code: suggested,
                  name: `Tahun Pelajaran ${suggested}`,
                  quotaTotal: null,
                  isActive: true,
                });
                setWaves([]);
                setRequirements(
                  defaultRequirements.map((item) => ({
                    ...item,
                    id: undefined,
                  }))
                );
                setAnnouncements([]);
              }}
            >
              + Tahun baru
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label>
              <span className={labelClass}>Kode tahun pelajaran</span>
              <input
                className={inputClass}
                value={year.code}
                onChange={(e) =>
                  setYear({ ...year, code: e.target.value })
                }
              />
            </label>

            <label>
              <span className={labelClass}>Nama tahun pelajaran</span>
              <input
                className={inputClass}
                value={year.name}
                onChange={(e) =>
                  setYear({ ...year, name: e.target.value })
                }
              />
            </label>

            <label>
              <span className={labelClass}>
                Kuota total (kosongkan jika belum ditetapkan)
              </span>
              <input
                type="number"
                min="1"
                className={inputClass}
                value={year.quotaTotal ?? ''}
                onChange={(e) =>
                  setYear({
                    ...year,
                    quotaTotal: e.target.value
                      ? Number(e.target.value)
                      : null,
                  })
                }
              />
            </label>
          </div>

          {newYear && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              Tahun pelajaran baru akan menjadi aktif setelah disimpan. Data tahun sebelumnya tetap tersimpan di database dan akan otomatis dibackup sebagai snapshot JSON ke Cloudflare R2.
            </p>
          )}

          <div>
            <p className={labelClass}>Riwayat tahun pelajaran (klik untuk melihat)</p>
            <div className="flex flex-wrap gap-2">
              {years.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setNewYear(false);
                    if (item.id) void refresh(item.id);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    item.id === year.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {item.code}
                  {item.isActive ? ' · Aktif' : ''}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {tab === 'waves' && (
        <section className="space-y-3 rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">
                Gelombang pendaftaran
              </h2>
              <p className="text-sm text-slate-500">
                Tanggal dan kuota dapat diatur per gelombang.
              </p>
            </div>

            <button
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              onClick={() => setWaves([...waves, newWave()])}
            >
              + Tambah gelombang
            </button>
          </div>

          {waves.length === 0 && (
            <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
              Belum ada gelombang. Tambahkan gelombang pendaftaran.
            </p>
          )}

          {waves.map((wave, index) => (
            <div
              key={wave.id ?? `new-${index}`}
              className="grid gap-3 rounded-lg border p-4 md:grid-cols-2"
            >
              <div className="md:col-span-2 flex items-center justify-between">
                <strong className="text-sm">
                  Gelombang {index + 1}
                </strong>

                <button
                  className="text-xs font-semibold text-red-600"
                  onClick={() =>
                    setWaves(
                      wave.id
                        ? waves.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, status: 'ARCHIVED' }
                              : item
                          )
                        : waves.filter(
                            (_, itemIndex) => itemIndex !== index
                          )
                    )
                  }
                >
                  Arsipkan / keluarkan
                </button>
              </div>

              <label>
                <span className={labelClass}>Kode</span>
                <input
                  className={inputClass}
                  value={wave.code}
                  onChange={(e) =>
                    setWaves(
                      waves.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, code: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label>
                <span className={labelClass}>Nama gelombang</span>
                <input
                  className={inputClass}
                  value={wave.name}
                  onChange={(e) =>
                    setWaves(
                      waves.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, name: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label>
                <span className={labelClass}>Mulai pendaftaran</span>
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={wave.startsAt ?? ''}
                  onChange={(e) =>
                    setWaves(
                      waves.map((item, itemIndex) =>
                        itemIndex === index
                          ? {
                              ...item,
                              startsAt: e.target.value || null,
                            }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label>
                <span className={labelClass}>Akhir pendaftaran</span>
                <input
                  type="datetime-local"
                  className={inputClass}
                  value={wave.endsAt ?? ''}
                  onChange={(e) =>
                    setWaves(
                      waves.map((item, itemIndex) =>
                        itemIndex === index
                          ? {
                              ...item,
                              endsAt: e.target.value || null,
                            }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label>
                <span className={labelClass}>
                  Kuota gelombang (kosong = tanpa batas khusus)
                </span>
                <input
                  type="number"
                  min="1"
                  className={inputClass}
                  value={wave.quota ?? ''}
                  onChange={(e) =>
                    setWaves(
                      waves.map((item, itemIndex) =>
                        itemIndex === index
                          ? {
                              ...item,
                              quota: e.target.value
                                ? Number(e.target.value)
                                : null,
                            }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label>
                <span className={labelClass}>Status</span>
                <select
                  className={inputClass}
                  value={wave.status}
                  onChange={(e) =>
                    setWaves(
                      waves.map((item, itemIndex) =>
                        itemIndex === index
                          ? {
                              ...item,
                              status: e.target.value as Wave['status'],
                            }
                          : item
                      )
                    )
                  }
                >
                  {[
                    'DRAFT',
                    'SCHEDULED',
                    'OPEN',
                    'CLOSED',
                    'ARCHIVED',
                  ].map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
              </label>

              <label className="md:col-span-2">
                <span className={labelClass}>Deskripsi</span>
                <textarea
                  className={inputClass}
                  rows={2}
                  value={wave.description ?? ''}
                  onChange={(e) =>
                    setWaves(
                      waves.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, description: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </label>
            </div>
          ))}
        </section>
      )}

      {tab === 'docs' && (
        <section className="space-y-3 rounded-xl border bg-white p-5">
          <div>
            <h2 className="text-lg font-bold">
              Persyaratan dokumen
            </h2>
            <p className="text-sm text-slate-500">
              Aktifkan persyaratan dan tentukan ukuran serta format file yang diterima.
            </p>
          </div>

          {requirements.map((requirement, index) => (
            <div
              key={requirement.type}
              className="grid gap-3 rounded-lg border p-4 md:grid-cols-2"
            >
              <label>
                <span className={labelClass}>Nama persyaratan</span>
                <input
                  className={inputClass}
                  value={requirement.label}
                  onChange={(e) =>
                    setRequirements(
                      requirements.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, label: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label>
                <span className={labelClass}>Jenis dokumen</span>
                <input
                  disabled
                  className={`${inputClass} bg-slate-100`}
                  value={requirement.type}
                />
              </label>

              <label>
                <span className={labelClass}>Maksimum ukuran (MB)</span>
                <input
                  type="number"
                  min="1"
                  max="5"
                  className={inputClass}
                  value={requirement.maxSizeBytes / 1048576}
                  onChange={(e) =>
                    setRequirements(
                      requirements.map((item, itemIndex) =>
                        itemIndex === index
                          ? {
                              ...item,
                              maxSizeBytes: Math.round(
                                Number(e.target.value) * 1048576
                              ),
                            }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label>
                <span className={labelClass}>Format file</span>
                <div className="flex flex-wrap gap-3 pt-2 text-sm">
                  {[
                    'image/jpeg',
                    'image/png',
                    'application/pdf',
                  ].map((mimeType) => (
                    <label
                      key={mimeType}
                      className="flex items-center gap-1"
                    >
                      <input
                        type="checkbox"
                        checked={requirement.allowedMimeTypes.includes(
                          mimeType
                        )}
                        onChange={(e) =>
                          setRequirements(
                            requirements.map((item, itemIndex) =>
                              itemIndex === index
                                ? {
                                    ...item,
                                    allowedMimeTypes: e.target.checked
                                      ? [
                                          ...item.allowedMimeTypes,
                                          mimeType,
                                        ]
                                      : item.allowedMimeTypes.filter(
                                          (value) => value !== mimeType
                                        ),
                                  }
                                : item
                            )
                          )
                        }
                      />
                      {mimeType.split('/')[1].toUpperCase()}
                    </label>
                  ))}
                </div>
              </label>

              <label className="md:col-span-2">
                <span className={labelClass}>Keterangan</span>
                <input
                  className={inputClass}
                  value={requirement.description ?? ''}
                  onChange={(e) =>
                    setRequirements(
                      requirements.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, description: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </label>

              <div className="flex flex-wrap gap-5 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={requirement.isRequired}
                    onChange={(e) =>
                      setRequirements(
                        requirements.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, isRequired: e.target.checked }
                            : item
                        )
                      )
                    }
                  />
                  Wajib diunggah
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={requirement.isActive}
                    onChange={(e) =>
                      setRequirements(
                        requirements.map((item, itemIndex) =>
                          itemIndex === index
                            ? { ...item, isActive: e.target.checked }
                            : item
                        )
                      )
                    }
                  />
                  Aktif
                </label>
              </div>
            </div>
          ))}
        </section>
      )}

      {tab === 'announcements' && (
        <section className="space-y-3 rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold">Pengumuman</h2>
              <p className="text-sm text-slate-500">
                Simpan sebagai draf atau publikasikan.
              </p>
            </div>

            <button
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white"
              onClick={() =>
                setAnnouncements([
                  ...announcements,
                  {
                    title: 'Pengumuman baru',
                    content: '',
                    isPublished: false,
                  },
                ])
              }
            >
              + Tambah pengumuman
            </button>
          </div>

          {announcements.map((announcement, index) => (
            <div
              key={announcement.id ?? `announcement-${index}`}
              className="space-y-3 rounded-lg border p-4"
            >
              <div className="flex items-center justify-between">
                <strong className="text-sm">
                  Pengumuman {index + 1}
                </strong>

                <button
                  className="text-xs font-semibold text-red-600"
                  onClick={() =>
                    setAnnouncements(
                      announcement.id
                        ? announcements.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, isPublished: false }
                              : item
                          )
                        : announcements.filter(
                            (_, itemIndex) => itemIndex !== index
                          )
                    )
                  }
                >
                  Batalkan publikasi / keluarkan
                </button>
              </div>

              <label className="block">
                <span className={labelClass}>Judul</span>
                <input
                  className={inputClass}
                  value={announcement.title}
                  onChange={(e) =>
                    setAnnouncements(
                      announcements.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, title: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label className="block">
                <span className={labelClass}>Isi pengumuman</span>
                <textarea
                  rows={4}
                  className={inputClass}
                  value={announcement.content}
                  onChange={(e) =>
                    setAnnouncements(
                      announcements.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, content: e.target.value }
                          : item
                      )
                    )
                  }
                />
              </label>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={announcement.isPublished}
                  onChange={(e) =>
                    setAnnouncements(
                      announcements.map((item, itemIndex) =>
                        itemIndex === index
                          ? { ...item, isPublished: e.target.checked }
                          : item
                      )
                    )
                  }
                />
                Publikasikan
              </label>
            </div>
          ))}
        </section>
      )}

      <div className="sticky bottom-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white/95 p-3 shadow-lg backdrop-blur">
        <p className="text-xs text-slate-500">
          Perubahan hanya diterapkan setelah disimpan.
        </p>

        <button
          disabled={saving}
          onClick={() => void save()}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
        >
          {saving ? 'Menyimpan...' : 'Simpan konfigurasi'}
        </button>
      </div>
    </div>
  );
}
