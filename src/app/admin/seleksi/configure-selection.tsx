
'use client';

import { useState } from 'react';

type Component = {
  id: string;
  category: string;
  name: string;
  description: string | null;
  maxScore: string | number;
  weight: string | number | null;
  isRequired: boolean;
  isActive: boolean;
};

type EditableComponent = Omit<Component, 'maxScore' | 'weight'> & {
  maxScore: number;
  weight: string;
};

const labels: Record<string, string> = {
  ADMINISTRATION: 'Administrasi',
  QURAN_RECITATION: "Baca Al-Qur'an",
  GENERAL_INTERVIEW: 'Wawancara umum',
  ACADEMIC_TEST: 'Tes akademik',
  APPLICANT_INTERVIEW: 'Wawancara calon murid',
  PARENT_INTERVIEW: 'Wawancara orang tua',
};

function normalizeComponents(
  items: Component[]
): EditableComponent[] {
  return items.map((item) => ({
    ...item,
    maxScore: Number(item.maxScore),
    weight: item.weight === null ? '' : String(item.weight),
  }));
}

export default function ConfigureSelection({
  initialComponents,
  canEdit,
}: {
  initialComponents: Component[];
  canEdit: boolean;
}) {
  const [components, setComponents] = useState<EditableComponent[]>(
    () => normalizeComponents(initialComponents)
  );

  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const total = components.reduce(
    (sum, item) =>
      sum + (item.weight === '' ? 0 : Number(item.weight)),
    0
  );

  const anyWeight = components.some((item) => item.weight !== '');

  async function save() {
    setMessage('');

    if (
      anyWeight &&
      (
        components.some((item) => item.weight === '') ||
        Math.abs(total - 100) > 0.001
      )
    ) {
      setMessage(
        'Isi seluruh bobot dan pastikan totalnya tepat 100%.'
      );
      return;
    }

    if (
      components.some(
        (item) =>
          !Number.isFinite(item.maxScore) ||
          item.maxScore < 1 ||
          item.maxScore > 10000
      )
    ) {
      setMessage(
        'Nilai maksimal harus berada antara 1 sampai 10.000.'
      );
      return;
    }

    if (
      components.some(
        (item) =>
          item.weight !== '' &&
          (
            !Number.isFinite(Number(item.weight)) ||
            Number(item.weight) < 0 ||
            Number(item.weight) > 100
          )
      )
    ) {
      setMessage('Bobot harus berada antara 0 sampai 100%.');
      return;
    }

    setBusy(true);

    try {
      const response = await fetch(
        '/api/admin/selection/components',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            components: components.map((item) => ({
              category: item.category,
              name: item.name,
              description: item.description,
              maxScore: Number(item.maxScore),
              weight:
                item.weight === '' ? null : Number(item.weight),
              isRequired: item.isRequired,
              isActive: item.isActive,
            })),
          }),
        }
      );

      const data = (await response.json()) as {
        error?: string;
      };

      setMessage(
        response.ok
          ? 'Konfigurasi berhasil disimpan.'
          : data.error || 'Gagal menyimpan konfigurasi.'
      );
    } catch {
      setMessage('Tidak dapat menghubungi server.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#e1e7de] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.15em] text-[#a1843e]">
            Pengaturan administrator
          </p>

          <h2 className="mt-1 text-lg font-semibold text-[#17382f]">
            Komponen dan bobot seleksi
          </h2>

          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#68756f]">
            Enam kategori sudah disiapkan. Bobot dan ambang kelulusan
            belum ditentukan sekolah, sehingga nilai akhir belum
            dihitung otomatis.
          </p>
        </div>

        <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
          {anyWeight
            ? `Total bobot ${total}%`
            : 'Bobot belum ditetapkan'}
        </span>
      </div>

      <div className="mt-5 space-y-3">
        {components.map((item, index) => (
          <div
            key={item.category}
            className="grid gap-3 rounded-xl border border-[#e6ebe4] bg-[#fbfcfa] p-4 md:grid-cols-[1.2fr_.7fr_.7fr]"
          >
            <div>
              <p className="text-sm font-semibold text-[#17382f]">
                {index + 1}. {labels[item.category] || item.name}
              </p>

              <input
                aria-label={`Nama ${item.name}`}
                disabled={!canEdit}
                value={item.name}
                onChange={(e) =>
                  setComponents((previous) =>
                    previous.map((entry) =>
                      entry.category === item.category
                        ? { ...entry, name: e.target.value }
                        : entry
                    )
                  )
                }
                className="mt-2 w-full rounded-lg border border-[#dce4dc] bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />

              <label className="mt-2 flex items-center gap-2 text-xs text-[#68756f]">
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={item.isRequired}
                  onChange={(e) =>
                    setComponents((previous) =>
                      previous.map((entry) =>
                        entry.category === item.category
                          ? {
                              ...entry,
                              isRequired: e.target.checked,
                            }
                          : entry
                      )
                    )
                  }
                />
                Wajib dinilai
              </label>
            </div>

            <label className="text-xs font-medium text-[#68756f]">
              Nilai maksimal
              <input
                type="number"
                min="1"
                max="10000"
                disabled={!canEdit}
                value={item.maxScore}
                onChange={(e) =>
                  setComponents((previous) =>
                    previous.map((entry) =>
                      entry.category === item.category
                        ? {
                            ...entry,
                            maxScore:
                              e.target.value === ''
                                ? 0
                                : Number(e.target.value),
                          }
                        : entry
                    )
                  )
                }
                className="mt-2 w-full rounded-lg border border-[#dce4dc] bg-white px-3 py-2 text-sm text-[#17382f] disabled:bg-slate-100"
              />
            </label>

            <label className="text-xs font-medium text-[#68756f]">
              Bobot (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="Belum ditetapkan"
                disabled={!canEdit}
                value={item.weight}
                onChange={(e) =>
                  setComponents((previous) =>
                    previous.map((entry) =>
                      entry.category === item.category
                        ? {
                            ...entry,
                            weight: e.target.value,
                          }
                        : entry
                    )
                  )
                }
                className="mt-2 w-full rounded-lg border border-[#dce4dc] bg-white px-3 py-2 text-sm text-[#17382f] disabled:bg-slate-100"
              />
            </label>
          </div>
        ))}
      </div>

      {canEdit && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            disabled={busy}
            onClick={() => void save()}
            className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0b5946] disabled:opacity-50"
          >
            {busy ? 'Menyimpan...' : 'Simpan konfigurasi'}
          </button>

          <span role="status" className="text-xs text-[#68756f]">
            {message}
          </span>
        </div>
      )}

      {!canEdit && (
        <p className="mt-4 text-xs text-[#68756f]">
          Hanya administrator yang dapat mengubah konfigurasi.
        </p>
      )}
    </section>
  );
}
