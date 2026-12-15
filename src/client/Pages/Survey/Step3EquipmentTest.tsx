import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link, useNavigate } from '../../portal/portalRouter';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import SurveyWizardHeader from '../../components/SurveyWizardHeader';
import {
  MainEquipmentUnit,
  parseSurveyMatras,
  PreTestStatus,
  SupportEquipmentCatalog,
  SupportPreCheckStatus,
  Survey,
  SurveyMatra,
} from '../../types/domain';

interface MainItemDraft {
  mainUnitId: number;
  equipmentCode: string;
  name: string;
  category: string;
  division: string;
  matra: string;
  bmnNumber: string | null;
  photoUrl: string;
  preTestStatus: PreTestStatus;
  preTestNotes: string;
  testedAt: string; // YYYY-MM-DD
  testVoltage: string;
}

interface SupportItemDraft {
  supportCatalogId: number;
  name: string;
  unit: string;
  photoUrl: string;
  availableQty: number;
  qtyBrought: number;
  preCheckStatus: SupportPreCheckStatus;
  preCheckNotes: string;
}

const MATRA_TITLES: Record<SurveyMatra, string> = {
  DARAT: 'Matra Darat',
  LAUT: 'Matra Laut / Maritim',
  UDARA: 'Matra Udara / Aerologi / Drone',
};

function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export const Step3EquipmentTest: React.FC = () => {
  const { surveyCode = 'SRV-2026-001' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [catalogMain, setCatalogMain] = useState<MainEquipmentUnit[]>([]);
  const [catalogSupport, setCatalogSupport] = useState<SupportEquipmentCatalog[]>([]);
  const [mainRows, setMainRows] = useState<MainItemDraft[]>([]);
  const [supportRows, setSupportRows] = useState<SupportItemDraft[]>([]);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/surveys/${surveyCode}`, { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/catalog/equipment', { credentials: 'include' }).then((r) => r.json()),
    ])
      .then(
        ([surveyData, catalogData]: [
          { survey?: Survey },
          { mainUnits?: MainEquipmentUnit[]; supportCatalog?: SupportEquipmentCatalog[] }
        ]) => {
          const allMain = catalogData?.mainUnits || [];
          const allSupport = catalogData?.supportCatalog || [];
          setCatalogMain(allMain);
          setCatalogSupport(allSupport);

          if (surveyData?.survey) {
            const s = surveyData.survey;
            setSurvey(s);
            const surveyDivision = s.division || 'METEOROLOGI';
            const surveyMatras = parseSurveyMatras(s.matras);

            if (s.mainItems && s.mainItems.length > 0) {
              setMainRows(
                s.mainItems.map((m) => ({
                  mainUnitId: m.mainUnitId,
                  equipmentCode: m.mainUnit.equipmentCode,
                  name: m.mainUnit.name,
                  category: m.mainUnit.category,
                  division: m.mainUnit.division || surveyDivision,
                  matra: m.mainUnit.matra || 'DARAT',
                  bmnNumber: m.mainUnit.bmnNumber ?? null,
                  photoUrl: m.mainUnit.photoUrl,
                  preTestStatus: m.preTestStatus,
                  preTestNotes: m.preTestNotes || '',
                  testedAt: m.testedAt ? m.testedAt.slice(0, 10) : todayDateString(),
                  testVoltage: m.testVoltage || '',
                }))
              );
            } else {
              // Pengguna memilih unit secara eksplisit dari katalog (tanpa auto-pilih)
              setMainRows([]);
            }

            if (s.supportItems && s.supportItems.length > 0) {
              setSupportRows(
                s.supportItems.map((sp) => ({
                  supportCatalogId: sp.supportCatalogId,
                  name: sp.supportCatalog.name,
                  unit: sp.supportCatalog.unit || 'Set',
                  photoUrl: sp.supportCatalog.photoUrl,
                  availableQty: sp.supportCatalog.availableQty,
                  qtyBrought: sp.qtyBrought,
                  preCheckStatus: (sp.preCheckStatus === 'TERKENDALA'
                    ? 'TERKENDALA'
                    : 'SIAP') as SupportPreCheckStatus,
                  preCheckNotes: sp.preCheckNotes || '',
                }))
              );
            } else {
              setSupportRows([]);
            }
          }
        }
      )
      .catch(() => {});
  }, [surveyCode]);

  const activeDivision = survey?.division || 'METEOROLOGI';
  const activeMatras = parseSurveyMatras(survey?.matras);

  const filteredCatalogMain = catalogMain.filter(
    (u) => u.division === activeDivision && activeMatras.includes(u.matra as SurveyMatra)
  );

  const totalItems = mainRows.length + supportRows.length;
  const passedItems =
    mainRows.filter((m) => m.preTestStatus === 'LOLOS').length +
    supportRows.filter((s) => s.preCheckStatus === 'SIAP').length;
  const terkendalaItems =
    mainRows.filter((m) => m.preTestStatus === 'TERKENDALA').length +
    supportRows.filter((s) => s.preCheckStatus === 'TERKENDALA').length;
  const belumDiujiItems = mainRows.filter((m) => m.preTestStatus === 'BELUM_DIUJI').length;
  const lolosTanpaVoltase = mainRows.filter(
    (m) => m.preTestStatus === 'LOLOS' && (!m.testVoltage.trim() || !m.testedAt)
  ).length;

  const readyPercentage =
    totalItems > 0 ? Math.round((passedItems / totalItems) * 1000) / 10 : 0;

  const hasTerkendala = terkendalaItems > 0;
  const hasBelumDiuji = belumDiujiItems > 0;
  const canProceedToStep4 =
    totalItems > 0 && !hasTerkendala && !hasBelumDiuji && lolosTanpaVoltase === 0;

  const terkendalaCodeList = [
    ...mainRows.filter((m) => m.preTestStatus === 'TERKENDALA').map((m) => m.equipmentCode),
    ...supportRows.filter((s) => s.preCheckStatus === 'TERKENDALA').map((s) => s.name),
  ];

  const handleToggleCatalogMainUnit = (unit: MainEquipmentUnit) => {
    const exists = mainRows.some((r) => r.mainUnitId === unit.id);
    if (exists) {
      setMainRows((prev) => prev.filter((r) => r.mainUnitId !== unit.id));
    } else {
      if (unit.condition !== 'BAIK' || unit.availability !== 'TERSEDIA') {
        setErrorMsg(
          `Unit ${unit.equipmentCode} (${unit.name}) sedang berstatus ${unit.condition} / ${unit.availability} dan terkunci di katalog master.`
        );
        return;
      }
      setErrorMsg(null);
      setMainRows((prev) => [
        ...prev,
        {
          mainUnitId: unit.id,
          equipmentCode: unit.equipmentCode,
          name: unit.name,
          category: unit.category,
          division: unit.division,
          matra: unit.matra,
          bmnNumber: unit.bmnNumber ?? null,
          photoUrl: unit.photoUrl,
          preTestStatus: 'BELUM_DIUJI',
          preTestNotes: unit.lastNotes || '',
          testedAt: todayDateString(),
          testVoltage: '',
        },
      ]);
    }
  };

  const handleToggleCatalogSupport = (cat: SupportEquipmentCatalog) => {
    const exists = supportRows.some((r) => r.supportCatalogId === cat.id);
    if (exists) {
      setSupportRows((prev) => prev.filter((r) => r.supportCatalogId !== cat.id));
    } else {
      setSupportRows((prev) => [
        ...prev,
        {
          supportCatalogId: cat.id,
          name: cat.name,
          unit: cat.unit || 'Set',
          photoUrl: cat.photoUrl,
          availableQty: cat.availableQty,
          qtyBrought: Math.min(1, Math.max(1, cat.availableQty)),
          preCheckStatus: 'SIAP',
          preCheckNotes: '',
        },
      ]);
    }
  };

  const handleSaveStep3 = async (redirectToStep4 = false) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);

    try {
      const res = await fetch(`/api/surveys/${surveyCode}/step3`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          mainItems: mainRows.map((m) => ({
            mainUnitId: m.mainUnitId,
            equipmentCode: m.equipmentCode,
            preTestStatus: m.preTestStatus,
            preTestNotes: m.preTestNotes,
            testedAt: m.testedAt
              ? new Date(`${m.testedAt}T09:00:00+07:00`).toISOString()
              : null,
            testVoltage: m.testVoltage,
          })),
          supportItems: supportRows.map((s) => ({
            supportCatalogId: s.supportCatalogId,
            name: s.name,
            qtyBrought: s.qtyBrought,
            preCheckStatus: s.preCheckStatus,
            preCheckNotes: s.preCheckNotes,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyimpan data uji kesiapan alat.');
      }

      if (data.survey) {
        setSurvey(data.survey);
      }
      setSuccessMsg(data.message || 'Hasil uji kesiapan alat berhasil disimpan.');

      if (redirectToStep4 && !data.isPostponed) {
        navigate(`/surveys/${surveyCode}/step4`);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan hasil uji alat.');
    } finally {
      setSaving(false);
    }
  };

  // Kelompokkan mainRows per Matra secara berurutan
  const matraOrder: SurveyMatra[] = ['DARAT', 'LAUT', 'UDARA'];
  const extraMatras = Array.from(
    new Set(mainRows.map((m) => m.matra as SurveyMatra))
  ).filter((m) => !activeMatras.includes(m));
  const displayMatraGroups = Array.from(
    new Set([...matraOrder.filter((m) => activeMatras.includes(m)), ...extraMatras])
  );

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased min-h-screen flex flex-col text-sm transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main
        className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto space-y-6"
        data-purpose="survey-step-container"
      >
        <SurveyWizardHeader
          currentStep={3}
          survey={survey}
          surveyCode={surveyCode}
          statusOverride={hasTerkendala ? 'POSTPONED' : undefined}
        />

        {/* Compact Equipment Readiness Summary Banner */}
        <section
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          data-purpose="step3-kpi-summary-banner"
        >
          <div className="space-y-1.5 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                Divisi: {activeDivision}
              </span>
              {activeMatras.map((m) => (
                <span
                  key={m}
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30"
                >
                  {m}
                </span>
              ))}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Katalog alat utama otomatis difilter untuk divisi <strong>{activeDivision}</strong>{' '}
              dan dikelompokkan per matra terpilih. Jika minimal 1 alat{' '}
              <code className="bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 px-1 py-0.5 rounded font-mono text-[11px]">
                TERKENDALA
              </code>
              , status tiket otomatis ditunda (
              <code className="font-mono text-[11px]">POSTPONED</code>).
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0 bg-slate-50/80 dark:bg-slate-800/70 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700/80">
            <div className="text-center px-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Total Item
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                {totalItems}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">Item</span>
              </p>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                {mainRows.length} Utama + {supportRows.length} Set
              </span>
            </div>

            <div className="text-center px-2 sm:border-l sm:border-slate-200 dark:sm:border-slate-700">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Lolos / Siap
              </p>
              <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                {passedItems}{' '}
                <span className="text-xs font-normal text-emerald-500 dark:text-emerald-400/80">
                  Item
                </span>
              </p>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block">
                {readyPercentage}% Siap
              </span>
            </div>

            <div className="text-center px-2 sm:border-l sm:border-slate-200 dark:sm:border-slate-700">
              <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                Terkendala
              </p>
              <p className="text-base font-bold text-rose-600 dark:text-rose-400">
                {terkendalaItems}{' '}
                <span className="text-xs font-normal text-rose-400">Item</span>
              </p>
              <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold block">
                {terkendalaCodeList[0] || 'Aman (0)'}
              </span>
            </div>

            <div className="text-center px-2 sm:border-l sm:border-slate-200 dark:sm:border-slate-700">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Belum Diuji
              </p>
              <p className="text-base font-bold text-slate-700 dark:text-slate-200">
                {belumDiujiItems}{' '}
                <span className="text-xs font-normal text-slate-400 dark:text-slate-500">Item</span>
              </p>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 block">
                {belumDiujiItems === 0 ? 'Selesai 100%' : 'Wajib Diuji'}
              </span>
            </div>
          </div>
        </section>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {successMsg}
          </div>
        )}

        {/* Katalog Picker (Filtered per Divisi & Matra) */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Pilih Unit Alat Utama ({activeDivision} — {activeMatras.join(', ')}) &amp; Paket Alat Pendukung
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Klik unit di bawah untuk menambah/mengeluarkan dari daftar uji keberangkatan. Unit
                dengan nomor BMN berbeda tetap ditampilkan terpisah.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMainRows((prev) =>
                  prev.map((m) => ({
                    ...m,
                    preTestStatus: 'LOLOS',
                    testedAt: m.testedAt || todayDateString(),
                  }))
                );
                setSupportRows((prev) =>
                  prev.map((s) => ({
                    ...s,
                    preCheckStatus: 'SIAP',
                  }))
                );
              }}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-xs font-bold transition"
            >
              Tandai Semua LOLOS / SIAP
            </button>
          </div>

          <div className="space-y-3">
            {activeMatras.map((matra) => {
              const unitsInMatra = filteredCatalogMain.filter((u) => u.matra === matra);
              return (
                <div key={matra} className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    {MATRA_TITLES[matra]} ({unitsInMatra.length} Unit Tersedia di Katalog)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {unitsInMatra.length === 0 ? (
                      <span className="text-xs text-slate-400 dark:text-slate-500 italic">
                        Tidak ada unit katalog pada matra {matra}.
                      </span>
                    ) : (
                      unitsInMatra.map((u) => {
                        const selected = mainRows.some((r) => r.mainUnitId === u.id);
                        const locked = u.condition !== 'BAIK' || u.availability !== 'TERSEDIA';
                        return (
                          <button
                            key={u.id}
                            type="button"
                            disabled={locked && !selected}
                            onClick={() => handleToggleCatalogMainUnit(u)}
                            className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                              selected
                                ? 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 border-indigo-400 dark:border-indigo-500/60 shadow-2xs'
                                : locked
                                ? 'bg-rose-50/60 dark:bg-rose-500/10 text-rose-400 border-rose-200 dark:border-rose-500/25 cursor-not-allowed'
                                : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <img
                              src={u.photoUrl}
                              alt={u.name}
                              className="w-6 h-6 rounded object-contain bg-white border border-slate-200 dark:border-slate-700"
                            />
                            <div className="text-left">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-bold">{u.equipmentCode}</span>
                                {u.bmnNumber && (
                                  <span className="text-[10px] font-mono bg-white dark:bg-slate-900 px-1.5 py-0.2 rounded border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400">
                                    BMN: {u.bmnNumber}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] truncate max-w-[200px]">{u.name}</div>
                            </div>
                            <span className="ml-1 font-bold">
                              {selected ? 'Dipilih' : locked ? u.availability : '+ Tambah'}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Alat Pendukung (Paketan / Set — Tanpa Nomor BMN)
            </div>
            <div className="flex flex-wrap gap-2">
              {catalogSupport.map((c) => {
                const selected = supportRows.some((r) => r.supportCatalogId === c.id);
                return (
                  <button
                    key={`sup-${c.id}`}
                    type="button"
                    onClick={() => handleToggleCatalogSupport(c)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      selected
                        ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-200 border-emerald-400 dark:border-emerald-500/50'
                        : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <img
                      src={c.photoUrl}
                      alt={c.name}
                      className="w-5 h-5 rounded object-contain bg-white border border-slate-200 dark:border-slate-700"
                    />
                    <span className="truncate max-w-[180px]">{c.name}</span>
                    <span className="text-[10px] font-mono">
                      ({c.availableQty} Set)
                    </span>
                    <span>{selected ? 'Dipilih' : '+'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION A: ALAT UTAMA — VERTICAL LIST DIKELOMPOKKAN PER MATRA */}
        <section
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm"
          data-purpose="table-a-primary-equipment"
        >
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800/70 dark:to-slate-900">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                  A
                </span>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Uji Fungsi Alat Utama ({activeDivision})
                </h2>
                <span className="text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-500/30">
                  Daftar Vertikal per Matra
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Periksa fisik, isi tanggal uji fungsi (testedAt), keterangan hasil uji, dan pilih
                status uji bersih (LOLOS / TERKENDALA / BELUM_DIUJI).
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-lg shrink-0">
              {mainRows.length} Unit Dipilih
            </span>
          </div>

          <div className="p-5 space-y-6">
            {mainRows.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                Belum ada Alat Utama yang dipilih. Pilih minimal 1 unit dari katalog di atas.
              </div>
            ) : (
              displayMatraGroups.map((matra) => {
                const itemsInGroup = mainRows
                  .map((row, idx) => ({ row, idx }))
                  .filter((x) => x.row.matra === matra);

                if (itemsInGroup.length === 0) return null;

                return (
                  <div key={matra} className="space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        {MATRA_TITLES[matra as SurveyMatra] || `Matra ${matra}`} ({itemsInGroup.length} Unit)
                      </h3>
                    </div>

                    {/* Vertical List Cards */}
                    <div className="space-y-3">
                      {itemsInGroup.map(({ row, idx }) => {
                        const isTerkendala = row.preTestStatus === 'TERKENDALA';
                        const isLolos = row.preTestStatus === 'LOLOS';
                        const isBelum = row.preTestStatus === 'BELUM_DIUJI';

                        return (
                          <div
                            key={row.mainUnitId}
                            className={`rounded-2xl border p-4 sm:p-5 transition-colors space-y-4 ${
                              isTerkendala
                                ? 'bg-rose-50/40 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/35'
                                : isLolos
                                ? 'bg-emerald-50/20 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                                : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80'
                            }`}
                          >
                            {/* Top Row: Photo, Name, Code, BMN, Clean Status Buttons */}
                            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                              <div className="flex items-start gap-4">
                                <div className="w-16 h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center overflow-hidden p-1.5 shrink-0 shadow-2xs">
                                  <img
                                    src={row.photoUrl}
                                    alt={row.name}
                                    className="w-12 h-12 object-contain"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
                                    {row.name}
                                    {isLolos && (
                                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
                                        ✓ Lolos
                                      </span>
                                    )}
                                  </h4>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono font-bold text-xs px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                                      Kode Unit: {row.equipmentCode}
                                    </span>
                                    <span className="font-mono font-semibold text-xs px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                      No. BMN: {row.bmnNumber || 'Tidak ada'}
                                    </span>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                      Kategori: {row.category}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Clean Status Toggle Buttons */}
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMainRows((prev) =>
                                      prev.map((m) => m.mainUnitId === row.mainUnitId ? { ...m, preTestStatus: 'LOLOS' } : m
                                      )
                                    )
                                  }
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                                    isLolos
                                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                      : 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-50 dark:hover:bg-emerald-500/15'
                                  }`}
                                >
                                  LOLOS
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMainRows((prev) =>
                                      prev.map((m) => m.mainUnitId === row.mainUnitId ? { ...m, preTestStatus: 'TERKENDALA' } : m
                                      )
                                    )
                                  }
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                                    isTerkendala
                                      ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                      : 'bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-500/15'
                                  }`}
                                >
                                  TERKENDALA
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMainRows((prev) =>
                                      prev.map((m) => m.mainUnitId === row.mainUnitId ? { ...m, preTestStatus: 'BELUM_DIUJI' } : m
                                      )
                                    )
                                  }
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                                    isBelum
                                      ? 'bg-slate-600 text-white border-slate-600 shadow-xs'
                                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  BELUM_DIUJI
                                </button>
                              </div>
                            </div>

                            {/* Bottom Row: Tanggal Uji Fungsi & Keterangan Uji Fungsi */}
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/70">
                              <div className="md:col-span-3 space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                  Tanggal Uji Fungsi
                                </label>
                                <input
                                  type="date"
                                  value={row.testedAt}
                                  onChange={(e) =>
                                    setMainRows((prev) =>
                                      prev.map((m) => m.mainUnitId === row.mainUnitId ? { ...m, testedAt: e.target.value } : m
                                      )
                                    )
                                  }
                                  className="w-full text-xs font-medium rounded-xl px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                                />
                              </div>

                              <div className="md:col-span-3 space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                  Voltase / Kondisi{isLolos ? <span className="text-rose-500"> *</span> : null}
                                </label>
                                <input
                                  type="text"
                                  value={row.testVoltage}
                                  maxLength={100}
                                  onChange={(e) =>
                                    setMainRows((prev) =>
                                      prev.map((m) =>
                                        m.mainUnitId === row.mainUnitId
                                          ? { ...m, testVoltage: e.target.value }
                                          : m
                                      )
                                    )
                                  }
                                  placeholder="Contoh: 12.6 V / Normal"
                                  className="w-full text-xs rounded-xl px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                />
                              </div>

                              <div className="md:col-span-6 space-y-1">
                                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                                  Keterangan Uji Fungsi
                                </label>
                                <input
                                  type="text"
                                  value={row.preTestNotes}
                                  onChange={(e) =>
                                    setMainRows((prev) =>
                                      prev.map((m) => m.mainUnitId === row.mainUnitId ? { ...m, preTestNotes: e.target.value } : m
                                      )
                                    )
                                  }
                                  placeholder="Contoh: Tegangan baterai 12.6V normal, fungsi rekam data logger aktif"
                                  className={`w-full text-xs rounded-xl px-3 py-2 border bg-white dark:bg-slate-800/90 placeholder:text-slate-400 dark:placeholder:text-slate-500 ${
                                    isTerkendala
                                      ? 'border-rose-300 dark:border-rose-500/50 text-rose-800 dark:text-rose-200'
                                      : 'border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                                  }`}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* SECTION B: ALAT PENDUKUNG (PAKETAN / SET — SEDERHANA) */}
        <section
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm"
          data-purpose="table-b-supporting-equipment"
        >
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800/70 dark:to-slate-900">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                  B
                </span>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Alat Pendukung (Paketan / Set)
                </h2>
                <span className="text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">
                  Satuan Set • Tanpa BMN &amp; Tanpa Uji Teknis Rumit
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Cukup centang kesiapan dan tentukan jumlah Set yang akan dibawa sesuai stok gudang
                yang tersedia.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-lg shrink-0">
              {supportRows.length} Paket Set Dipilih
            </span>
          </div>

          <div className="p-5 space-y-3">
            {supportRows.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-700 rounded-2xl">
                Tidak ada Alat Pendukung yang dipilih (opsional).
              </div>
            ) : (
              supportRows.map((row) => {
                const isSiap = row.preCheckStatus === 'SIAP';
                return (
                  <div
                    key={row.supportCatalogId}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition ${
                      isSiap
                        ? 'bg-emerald-50/20 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                        : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-center p-1.5 shrink-0">
                        <img
                          src={row.photoUrl}
                          alt={row.name}
                          className="w-9 h-9 object-contain"
                        />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                          {row.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Stok tersedia di gudang:{' '}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {row.availableQty} {row.unit || 'Set'}
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      {/* Jumlah Set / Paket */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          Jumlah Dibawa:
                        </span>
                        <div className="inline-flex items-center border border-slate-300 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 overflow-hidden">
                          <input
                            type="number"
                            min={1}
                            max={row.availableQty}
                            value={row.qtyBrought}
                            onChange={(e) => {
                              const val = Math.max(
                                1,
                                Math.min(row.availableQty, Number(e.target.value) || 1)
                              );
                              setSupportRows((prev) =>
                                prev.map((s) => (s.supportCatalogId === row.supportCatalogId ? { ...s, qtyBrought: val } : s))
                              );
                            }}
                            className="w-14 text-center text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-transparent py-1.5 px-1 border-0 focus:ring-0"
                          />
                          <span className="px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-semibold border-l border-slate-200 dark:border-slate-700">
                            {row.unit || 'Set'}
                          </span>
                        </div>
                      </div>

                      {/* Toggle Terkendala (default Siap; tanpa uji fungsi) */}
                      <label
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer transition select-none ${
                          isSiap
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : 'bg-rose-600 text-white border-rose-600'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={!isSiap}
                          onChange={(e) =>
                            setSupportRows((prev) =>
                              prev.map((s) =>
                                s.supportCatalogId === row.supportCatalogId
                                  ? {
                                      ...s,
                                      preCheckStatus: e.target.checked ? 'TERKENDALA' : 'SIAP',
                                    }
                                  : s
                              )
                            )
                          }
                          className="sr-only"
                        />
                        <span>{isSiap ? 'Siap dibawa' : 'TERKENDALA (klik untuk batal)'}</span>
                      </label>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* GUARD CONDITION BANNER */}
        {hasTerkendala ? (
          <section
            className="bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/35 rounded-2xl p-5 shadow-sm"
            data-purpose="guard-condition-banner"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5 font-bold">
                !
              </div>
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200 tracking-tight">
                    Aturan Keberangkatan (Guard Condition): Tiket Ditunda
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-200 dark:bg-amber-500/25 text-amber-900 dark:text-amber-200">
                    POSTPONED
                  </span>
                </div>
                <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                  Terdapat <strong>{terkendalaItems} alat berstatus TERKENDALA</strong> (
                  <span className="font-mono font-bold bg-amber-100 dark:bg-amber-500/20 px-1 py-0.5 rounded">
                    {terkendalaCodeList.join(', ')}
                  </span>
                  ). Tiket tidak dapat diajukan ke Admin sampai unit diganti atau lolos uji ulang.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section
            className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-5 shadow-sm"
            data-purpose="guard-condition-banner"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5 font-bold">
                ✓
              </div>
              <div className="space-y-1 flex-1">
                <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  {canProceedToStep4
                    ? 'Seluruh Alat Lolos Uji Kesiapan (100% LOLOS / SIAP)'
                    : totalItems === 0
                    ? 'Pilih minimal 1 peralatan pada katalog di atas'
                    : belumDiujiItems > 0
                    ? 'Silakan selesaikan pengujian seluruh peralatan yang masih berstatus BELUM_DIUJI'
                    : 'Lengkapi Tanggal Uji dan Voltase / Kondisi pada Alat Utama yang berstatus LOLOS'}
                </h3>
                <p className="text-xs text-emerald-800 dark:text-emerald-300/90">
                  {canProceedToStep4
                    ? 'Tidak ada peralatan yang terkendala. Anda dapat melanjutkan ke Langkah 4 (Tinjau & Ajukan ke Admin).'
                    : totalItems === 0
                    ? 'Belum ada Alat Utama atau Alat Pendukung yang dipilih.'
                    : belumDiujiItems > 0
                    ? `Masih terdapat ${belumDiujiItems} item berstatus BELUM_DIUJI.`
                    : `Terdapat ${lolosTanpaVoltase} Alat Utama berstatus LOLOS yang belum diisi Tanggal Uji atau Voltase / Kondisi.`}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Navigation Footer */}
        <footer
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          data-purpose="step-actions-footer"
        >
          <Link
            to={`/surveys/${surveyCode}/step2`}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-semibold rounded-xl transition-colors shadow-xs order-2 sm:order-1"
          >
            ← Kembali ke Langkah 2 (Dokumen Surat)
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 order-1 sm:order-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveStep3(false)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-white text-xs font-bold rounded-xl shadow-sm transition-colors ${
                hasTerkendala
                  ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200 dark:shadow-none'
                  : 'bg-slate-700 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600'
              }`}
            >
              <span>
                {hasTerkendala
                  ? 'Simpan sebagai Ditunda (POSTPONED)'
                  : 'Simpan Hasil Uji Alat'}
              </span>
            </button>

            <button
              type="button"
              disabled={!canProceedToStep4 || saving}
              onClick={() => handleSaveStep3(true)}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl transition-colors ${
                canProceedToStep4
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
              }`}
              title="Harus 100% lolos tanpa ada alat terkendala untuk lanjut"
            >
              <span>
                {canProceedToStep4
                  ? 'Lanjut ke Langkah 4: Tinjau & Ajukan →'
                  : 'Lanjut ke Tinjau & Ajukan (Terkunci - Syarat: 100% Alat Lolos)'}
              </span>
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Step3EquipmentTest;
