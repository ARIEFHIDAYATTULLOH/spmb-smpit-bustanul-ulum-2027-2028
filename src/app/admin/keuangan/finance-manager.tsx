
'use client';

import { useCallback, useEffect, useState } from 'react';

type FeeValueType = 'FIXED_AMOUNT' | 'PERCENTAGE';

type DecimalValue = string | number;

type Level = {
  id: string;
  code: string;
  name: string;
  groupName: string;
  sortOrder: number;
};

type Tariff = {
  occupationLevelCode: string;
  name: string;
  sppMonthly: string;
  buildingFee: string;
  pangkalFee: string;
  isConfigured: boolean;
};

type Discount = {
  code: string;
  name: string;
  priority: string;
  sppValueType: FeeValueType;
  sppValue: string;
  buildingValueType: FeeValueType;
  buildingValue: string;
  requiresEvidence: boolean;
  description: string;
  isActive: boolean;
};

type Settlement = {
  valueType: FeeValueType;
  sppValue: string;
  buildingValue: string;
  isActive: boolean;
};

type Assessment = {
  id: string;
  sppGross: number;
  buildingGross: number;
  pangkalGross: number;
  specialDiscountSpp: number;
  specialDiscountBuilding: number;
  sppAfterSpecial: number;
  buildingAfterSpecial: number;
  settlementDiscountSpp: number;
  settlementDiscountBuilding: number;
  amountDueAfterSpecial: number;
  amountDueIfSettled: number;
  settlementDiscountRequiresFullPayment: boolean;
  selectedSpecialDiscountCode: string | null;
  selectedSpecialDiscountName: string | null;
};

type ConfigResponse = {
  academicYear: {
    code: string;
    name: string;
  };
  levels: Level[];
  tariffs: Array<{
    occupationLevel: {
      code: string;
      name: string;
    };
    sppMonthly: DecimalValue;
    buildingFee: DecimalValue;
    pangkalFee: DecimalValue;
    isConfigured: boolean;
  }>;
  discounts: Array<{
    code: string;
    name: string;
    priority: number;
    sppValueType: FeeValueType;
    sppValue: DecimalValue;
    buildingValueType: FeeValueType;
    buildingValue: DecimalValue;
    requiresEvidence: boolean;
    description: string | null;
    isActive: boolean;
  }>;
  settlement: {
    valueType: FeeValueType;
    sppValue: DecimalValue;
    buildingValue: DecimalValue;
    isActive: boolean;
  };
};

type AssessmentResponse = {
  ok: boolean;
  applicantName: string;
  assessment: Assessment;
};

const emptyDiscount = (): Discount => ({
  code: '',
  name: '',
  priority: '',
  sppValueType: 'FIXED_AMOUNT',
  sppValue: '0',
  buildingValueType: 'FIXED_AMOUNT',
  buildingValue: '0',
  requiresEvidence: false,
  description: '',
  isActive: true,
});

const money = (value: unknown) =>
  Number(value ?? 0).toLocaleString('id-ID');

function isFeeValueType(value: string): value is FeeValueType {
  return value === 'FIXED_AMOUNT' || value === 'PERCENTAGE';
}

export default function FinanceManager({
  canEdit,
}: {
  canEdit: boolean;
}) {
  const [config, setConfig] = useState<ConfigResponse | null>(null);
  const [tariffs, setTariffs] = useState<Tariff[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);

  const [settlement, setSettlement] = useState<Settlement>({
    valueType: 'PERCENTAGE',
    sppValue: '0',
    buildingValue: '0',
    isActive: false,
  });

  const [message, setMessage] = useState('Memuat konfigurasi…');
  const [busy, setBusy] = useState(false);

  const [registrationNumber, setRegistrationNumber] = useState('');
  const [occupationLevelCode, setOccupationLevelCode] = useState('');
  const [parentOccupation, setParentOccupation] = useState('');
  const [eligibleSpecialDiscountCodes, setEligibleSpecialDiscountCodes] =
    useState<string[]>([]);

  const [assessmentMessage, setAssessmentMessage] = useState('');
  const [assessment, setAssessment] = useState<Assessment | null>(null);

  const fetchConfig = useCallback(async (): Promise<ConfigResponse> => {
    const response = await fetch('/api/admin/finance/config', {
      cache: 'no-store',
    });

    const data = (await response.json()) as ConfigResponse & {
      error?: string;
    };

    if (!response.ok) {
      throw new Error(data.error || 'Gagal memuat konfigurasi.');
    }

    return data;
  }, []);

  const applyConfig = useCallback((data: ConfigResponse) => {
    setConfig(data);

    setTariffs(
      data.tariffs.map((item) => ({
        occupationLevelCode: item.occupationLevel.code,
        name: item.occupationLevel.name,
        sppMonthly: String(item.sppMonthly),
        buildingFee: String(item.buildingFee),
        pangkalFee: String(item.pangkalFee),
        isConfigured: item.isConfigured,
      })),
    );

    setDiscounts(
      data.discounts.map((item) => ({
        code: item.code,
        name: item.name,
        priority: String(item.priority),
        sppValueType: item.sppValueType,
        sppValue: String(item.sppValue),
        buildingValueType: item.buildingValueType,
        buildingValue: String(item.buildingValue),
        requiresEvidence: item.requiresEvidence,
        description: item.description || '',
        isActive: item.isActive,
      })),
    );

    setSettlement({
      valueType: data.settlement.valueType,
      sppValue: String(data.settlement.sppValue),
      buildingValue: String(data.settlement.buildingValue),
      isActive: data.settlement.isActive,
    });

    setOccupationLevelCode(data.levels[0]?.code || '');
    setMessage('Konfigurasi berhasil dimuat.');
  }, []);

  const load = useCallback(async () => {
    const data = await fetchConfig();
    applyConfig(data);
  }, [fetchConfig, applyConfig]);

  useEffect(() => {
    let active = true;

    fetchConfig()
      .then((data) => {
        if (active) {
          applyConfig(data);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setMessage(
            error instanceof Error
              ? error.message
              : 'Gagal memuat konfigurasi.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [fetchConfig, applyConfig]);

  function updateTariff(
    code: string,
    field: keyof Tariff,
    value: string | boolean,
  ) {
    setTariffs((items) =>
      items.map((item) =>
        item.occupationLevelCode === code
          ? { ...item, [field]: value }
          : item,
      ),
    );
  }

  function updateDiscount(
    index: number,
    field: keyof Discount,
    value: string | boolean,
  ) {
    setDiscounts((items) =>
      items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }

  async function save() {
    setBusy(true);
    setMessage('');

    try {
      const response = await fetch('/api/admin/finance/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tariffs: tariffs.map((item) => ({
            occupationLevelCode: item.occupationLevelCode,
            sppMonthly: Number(item.sppMonthly),
            buildingFee: Number(item.buildingFee),
            pangkalFee: Number(item.pangkalFee),
            isConfigured: item.isConfigured,
          })),
          discounts: discounts.map((item) => ({
            ...item,
            priority: Number(item.priority),
            sppValue: Number(item.sppValue),
            buildingValue: Number(item.buildingValue),
          })),
          settlement: {
            ...settlement,
            sppValue: Number(settlement.sppValue),
            buildingValue: Number(settlement.buildingValue),
          },
        }),
      });

      const data = (await response.json()) as {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Gagal menyimpan.');
      }

      await load();
      setMessage('Pengaturan tarif dan diskon berhasil disimpan.');
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function assign() {
    setAssessment(null);
    setAssessmentMessage('Memproses penetapan tarif…');

    try {
      const response = await fetch('/api/admin/finance/assessment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          registrationNumber,
          occupationLevelCode,
          parentOccupation,
          eligibleSpecialDiscountCodes,
        }),
      });

      const data = (await response.json()) as Partial<AssessmentResponse> & {
        error?: string;
      };

      if (!response.ok || !data.assessment) {
        throw new Error(data.error || 'Penetapan gagal.');
      }

      setAssessment(data.assessment);
      setAssessmentMessage(
        `Tarif berhasil ditetapkan untuk ${data.applicantName || 'calon siswa'}.`,
      );
    } catch (error) {
      setAssessmentMessage(
        error instanceof Error
          ? error.message
          : 'Terjadi kesalahan.',
      );
    }
  }

  if (!config) {
    return (
      <p className="rounded-2xl border border-[#e1e7de] bg-white p-6 text-sm text-[#68756f]">
        {message}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.15em] text-[#a1843e]">
              Master tarif · {config.academicYear.code}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#17382f]">
              Tarif berdasarkan level pekerjaan
            </h2>
            <p className="mt-1 text-sm text-[#68756f]">
              Nominal diisi oleh administrator. Tarif belum dikonfigurasi
              tidak dapat digunakan untuk penetapan calon siswa.
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
            {tariffs.filter((item) => item.isConfigured).length}/22 tarif aktif
          </span>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b text-xs text-[#68756f]">
                <th className="pb-3 pr-3">Level pekerjaan</th>
                <th className="pb-3 pr-3">SPP / bulan (Rp)</th>
                <th className="pb-3 pr-3">Bangunan (Rp)</th>
                <th className="pb-3 pr-3">Pangkal (Rp)</th>
                <th className="pb-3">Aktif</th>
              </tr>
            </thead>

            <tbody>
              {tariffs.map((item) => (
                <tr
                  key={item.occupationLevelCode}
                  className="border-b border-[#edf1eb]"
                >
                  <td className="py-3 pr-3 font-medium text-[#17382f]">
                    {item.name}
                  </td>

                  {(
                    ['sppMonthly', 'buildingFee', 'pangkalFee'] as const
                  ).map((field) => (
                    <td key={field} className="py-3 pr-3">
                      <input
                        disabled={!canEdit}
                        type="number"
                        min="0"
                        step="1000"
                        value={item[field]}
                        onChange={(e) =>
                          updateTariff(
                            item.occupationLevelCode,
                            field,
                            e.target.value,
                          )
                        }
                        className="w-36 rounded-lg border border-[#dce4dc] px-3 py-2 text-sm disabled:bg-slate-100"
                      />
                    </td>
                  ))}

                  <td className="py-3">
                    <input
                      disabled={!canEdit}
                      type="checkbox"
                      checked={item.isConfigured}
                      onChange={(e) =>
                        updateTariff(
                          item.occupationLevelCode,
                          'isConfigured',
                          e.target.checked,
                        )
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.15em] text-[#a1843e]">
              Potongan khusus
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#17382f]">
              Satu potongan berdasarkan prioritas
            </h2>
            <p className="mt-1 text-sm text-[#68756f]">
              Potongan hanya untuk SPP dan bangunan. Pangkal tidak dapat
              dipotong.
            </p>
          </div>

          {canEdit && (
            <button
              onClick={() =>
                setDiscounts((items) => [...items, emptyDiscount()])
              }
              className="rounded-lg border border-[#cbd8cd] px-3 py-2 text-sm font-semibold text-[#0b5946]"
            >
              + Tambah
            </button>
          )}
        </div>

        <div className="mt-4 space-y-4">
          {discounts.map((item, index) => (
            <div
              key={`${item.code}-${index}`}
              className="rounded-xl border border-[#e6ebe4] bg-[#fbfcfa] p-4"
            >
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs text-[#68756f]">
                  Kode
                  <input
                    disabled={!canEdit}
                    value={item.code}
                    onChange={(e) =>
                      updateDiscount(index, 'code', e.target.value.toUpperCase())
                    }
                    placeholder="ANAK_YATIM"
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </label>

                <label className="text-xs text-[#68756f]">
                  Nama potongan
                  <input
                    disabled={!canEdit}
                    value={item.name}
                    onChange={(e) =>
                      updateDiscount(index, 'name', e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </label>

                <label className="text-xs text-[#68756f]">
                  Prioritas (angka terkecil tertinggi)
                  <input
                    disabled={!canEdit}
                    type="number"
                    min="1"
                    value={item.priority}
                    onChange={(e) =>
                      updateDiscount(index, 'priority', e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                  />
                </label>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="grid grid-cols-[1fr_1fr] gap-2">
                  <label className="text-xs text-[#68756f]">
                    Potongan SPP
                    <select
                      disabled={!canEdit}
                      value={item.sppValueType}
                      onChange={(e) => {
                        if (isFeeValueType(e.target.value)) {
                          updateDiscount(
                            index,
                            'sppValueType',
                            e.target.value,
                          );
                        }
                      }}
                      className="mt-1 w-full rounded-lg border px-2 py-2 text-sm"
                    >
                      <option value="FIXED_AMOUNT">Nominal (Rp)</option>
                      <option value="PERCENTAGE">Persentase (%)</option>
                    </select>
                  </label>

                  <label className="text-xs text-[#68756f]">
                    Nilai
                    <input
                      disabled={!canEdit}
                      type="number"
                      min="0"
                      value={item.sppValue}
                      onChange={(e) =>
                        updateDiscount(index, 'sppValue', e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-[1fr_1fr] gap-2">
                  <label className="text-xs text-[#68756f]">
                    Potongan bangunan
                    <select
                      disabled={!canEdit}
                      value={item.buildingValueType}
                      onChange={(e) => {
                        if (isFeeValueType(e.target.value)) {
                          updateDiscount(
                            index,
                            'buildingValueType',
                            e.target.value,
                          );
                        }
                      }}
                      className="mt-1 w-full rounded-lg border px-2 py-2 text-sm"
                    >
                      <option value="FIXED_AMOUNT">Nominal (Rp)</option>
                      <option value="PERCENTAGE">Persentase (%)</option>
                    </select>
                  </label>

                  <label className="text-xs text-[#68756f]">
                    Nilai
                    <input
                      disabled={!canEdit}
                      type="number"
                      min="0"
                      value={item.buildingValue}
                      onChange={(e) =>
                        updateDiscount(index, 'buildingValue', e.target.value)
                      }
                      className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#68756f]">
                <label className="flex items-center gap-2">
                  <input
                    disabled={!canEdit}
                    type="checkbox"
                    checked={item.requiresEvidence}
                    onChange={(e) =>
                      updateDiscount(
                        index,
                        'requiresEvidence',
                        e.target.checked,
                      )
                    }
                  />
                  Wajib bukti
                </label>

                <label className="flex items-center gap-2">
                  <input
                    disabled={!canEdit}
                    type="checkbox"
                    checked={item.isActive}
                    onChange={(e) =>
                      updateDiscount(index, 'isActive', e.target.checked)
                    }
                  />
                  Aktif
                </label>

                <span className="text-[11px] text-[#89938c]">
                  Nonaktifkan jika tidak digunakan
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[.15em] text-[#a1843e]">
          Diskon pelunasan
        </p>
        <h2 className="mt-1 text-lg font-semibold text-[#17382f]">
          Diskon jika seluruh kewajiban lunas
        </h2>
        <p className="mt-1 text-sm text-[#68756f]">
          Syarat: SPP 12 bulan, bangunan, dan pangkal lunas. Diskon hanya
          mengurangi sisa SPP dan bangunan setelah potongan khusus.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="text-xs text-[#68756f]">
            Jenis diskon
            <select
              disabled={!canEdit}
              value={settlement.valueType}
              onChange={(e) => {
                if (isFeeValueType(e.target.value)) {
                  const valueType = e.target.value;

                  if (isFeeValueType(valueType)) {
                    setSettlement((v) => ({
                      ...v,
                      valueType,
                    }));
                  }
                }
              }}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            >
              <option value="PERCENTAGE">Persentase (%)</option>
              <option value="FIXED_AMOUNT">Nominal (Rp)</option>
            </select>
          </label>

          <label className="text-xs text-[#68756f]">
            Nilai diskon SPP
            <input
              disabled={!canEdit}
              type="number"
              min="0"
              value={settlement.sppValue}
              onChange={(e) =>
                setSettlement((v) => ({
                  ...v,
                  sppValue: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            />
          </label>

          <label className="text-xs text-[#68756f]">
            Nilai diskon bangunan
            <input
              disabled={!canEdit}
              type="number"
              min="0"
              value={settlement.buildingValue}
              onChange={(e) =>
                setSettlement((v) => ({
                  ...v,
                  buildingValue: e.target.value,
                }))
              }
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            />
          </label>
        </div>

        <label className="mt-3 flex items-center gap-2 text-xs text-[#68756f]">
          <input
            disabled={!canEdit}
            type="checkbox"
            checked={settlement.isActive}
            onChange={(e) =>
              setSettlement((v) => ({
                ...v,
                isActive: e.target.checked,
              }))
            }
          />
          Aktifkan diskon pelunasan
        </label>
      </section>

      {canEdit && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            disabled={busy}
            onClick={save}
            className="rounded-xl bg-[#073d32] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? 'Menyimpan…' : 'Simpan seluruh pengaturan'}
          </button>

          <span role="status" className="text-sm text-[#68756f]">
            {message}
          </span>
        </div>
      )}

      <section className="rounded-2xl border border-[#e1e7de] bg-white p-5 sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[.15em] text-[#a1843e]">
          Penetapan level calon siswa
        </p>
        <h2 className="mt-1 text-lg font-semibold text-[#17382f]">
          Input hasil wawancara orang tua
        </h2>
        <p className="mt-1 text-sm text-[#68756f]">
          Pilih satu level pekerjaan dan tandai semua kriteria potongan yang
          memenuhi syarat. Sistem otomatis memilih satu potongan dengan
          prioritas tertinggi. Tarif harus sudah dikonfigurasi.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-[#68756f]">
            Nomor pendaftaran
            <input
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="SPMB2728-…"
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            />
          </label>

          <label className="text-xs text-[#68756f]">
            Level pekerjaan
            <select
              value={occupationLevelCode}
              onChange={(e) => setOccupationLevelCode(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            >
              {config.levels.map((level) => (
                <option key={level.code} value={level.code}>
                  {level.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs text-[#68756f]">
            Pekerjaan orang tua
            <input
              value={parentOccupation}
              onChange={(e) => setParentOccupation(e.target.value)}
              placeholder="Contoh: Guru"
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            />
          </label>

          <fieldset className="text-xs text-[#68756f]">
            <legend>
              Potongan yang memenuhi syarat (boleh pilih beberapa)
            </legend>

            <div className="mt-2 space-y-2">
              {discounts
                .filter((item) => item.isActive)
                .sort(
                  (a, b) => Number(a.priority) - Number(b.priority),
                )
                .map((item) => (
                  <label
                    key={item.code}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="checkbox"
                      checked={eligibleSpecialDiscountCodes.includes(
                        item.code,
                      )}
                      onChange={(e) =>
                        setEligibleSpecialDiscountCodes((prev) =>
                          e.target.checked
                            ? [...prev, item.code]
                            : prev.filter((code) => code !== item.code),
                        )
                      }
                    />
                    Prioritas {item.priority}: {item.name}
                  </label>
                ))}
            </div>

            <p className="mt-2 text-[11px]">
              Jika beberapa dipilih, sistem otomatis menerapkan satu
              potongan dengan prioritas tertinggi.
            </p>
          </fieldset>
        </div>

        <button
          onClick={assign}
          className="mt-4 rounded-xl border border-[#0b5946] px-5 py-3 text-sm font-semibold text-[#0b5946]"
        >
          Hitung dan simpan penetapan biaya
        </button>

        <p role="status" className="mt-3 text-sm text-[#68756f]">
          {assessmentMessage}
        </p>

        {assessment && (
          <div className="mt-4 grid gap-2 rounded-xl bg-[#f3f6f1] p-4 text-sm sm:grid-cols-2">
            <p>SPP 12 bulan: Rp{money(assessment.sppGross)}</p>
            <p>Bangunan: Rp{money(assessment.buildingGross)}</p>
            <p>Pangkal: Rp{money(assessment.pangkalGross)}</p>
            <p>
              Potongan khusus SPP: Rp
              {money(assessment.specialDiscountSpp)}
            </p>
            <p>
              Potongan khusus bangunan: Rp
              {money(assessment.specialDiscountBuilding)}
            </p>
            <p>
              Diskon pelunasan SPP (potensial): Rp
              {money(assessment.settlementDiscountSpp)}
            </p>
            <p>
              Diskon pelunasan bangunan (potensial): Rp
              {money(assessment.settlementDiscountBuilding)}
            </p>

            <p className="sm:col-span-2 text-xs text-[#68756f]">
              Potongan terpilih berdasarkan prioritas:{' '}
              {assessment.selectedSpecialDiscountName || 'Tidak ada'}.
            </p>

            <p className="font-semibold">
              Tagihan setelah potongan khusus: Rp
              {money(assessment.amountDueAfterSpecial)}
            </p>

            <p className="font-semibold text-[#0b5946]">
              Jika memenuhi syarat pelunasan: Rp
              {money(assessment.amountDueIfSettled)}
            </p>

            <p className="sm:col-span-2 text-xs text-[#68756f]">
              Diskon pelunasan di atas masih simulasi dan belum mengurangi
              tagihan resmi. Diskon baru berlaku setelah sistem pembayaran
              memverifikasi seluruh syarat pelunasan.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
