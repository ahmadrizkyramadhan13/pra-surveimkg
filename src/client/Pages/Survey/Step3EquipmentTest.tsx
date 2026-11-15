import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import {
  MainEquipmentUnit,
  PreTestStatus,
  SupportEquipmentCatalog,
  SupportPreCheckStatus,
  Survey,
} from '../../types/domain';

interface MainItemDraft {
  mainUnitId: number;
  equipmentCode: string;
  name: string;
  category: string;
  bmnNumber: string | null;
  photoUrl: string;
  preTestStatus: PreTestStatus;
  preTestNotes: string;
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

            if (s.mainItems && s.mainItems.length > 0) {
              setMainRows(
                s.mainItems.map((m) => ({
                  mainUnitId: m.mainUnitId,
                  equipmentCode: m.mainUnit.equipmentCode,
                  name: m.mainUnit.name,
                  category: m.mainUnit.category,
                  bmnNumber: m.mainUnit.bmnNumber ?? null,
                  photoUrl: m.mainUnit.photoUrl,
                  preTestStatus: m.preTestStatus,
                  preTestNotes: m.preTestNotes || '',
                }))
              );
            } else {
              // Default selection for brand new survey: available units with BELUM_DIUJI
              const defaultMain = allMain
                .filter((u) => u.availability === 'TERSEDIA' && u.condition === 'BAIK')
                .slice(0, 3)
                .map((u) => ({
                  mainUnitId: u.id,
                  equipmentCode: u.equipmentCode,
                  name: u.name,
                  category: u.category,
                  bmnNumber: u.bmnNumber ?? null,
                  photoUrl: u.photoUrl,
                  preTestStatus: 'BELUM_DIUJI' as PreTestStatus,
                  preTestNotes: u.lastNotes || '',
                }));
              setMainRows(defaultMain);
            }

            if (s.supportItems && s.supportItems.length > 0) {
              setSupportRows(
                s.supportItems.map((sp) => ({
                  supportCatalogId: sp.supportCatalogId,
                  name: sp.supportCatalog.name,
                  unit: sp.supportCatalog.unit,
                  photoUrl: sp.supportCatalog.photoUrl,
                  availableQty: sp.supportCatalog.availableQty,
                  qtyBrought: sp.qtyBrought,
                  preCheckStatus: sp.preCheckStatus,
                  preCheckNotes: sp.preCheckNotes || '',
                }))
              );
            } else {
              const defaultSupport = allSupport
                .filter((c) => c.availableQty >= 1)
                .map((c) => ({
                  supportCatalogId: c.id,
                  name: c.name,
                  unit: c.unit,
                  photoUrl: c.photoUrl,
                  availableQty: c.availableQty,
                  qtyBrought: Math.min(2, c.availableQty),
                  preCheckStatus: 'BELUM_DIUJI' as SupportPreCheckStatus,
                  preCheckNotes: '',
                }));
              setSupportRows(defaultSupport);
            }
          }
        }
      )
      .catch(() => {});
  }, [surveyCode]);

  const totalItems = mainRows.length + supportRows.length;
  const passedItems =
    mainRows.filter((m) => m.preTestStatus === 'LOLOS').length +
    supportRows.filter((s) => s.preCheckStatus === 'SIAP').length;
  const terkendalaItems =
    mainRows.filter((m) => m.preTestStatus === 'TERKENDALA').length +
    supportRows.filter((s) => s.preCheckStatus === 'TERKENDALA').length;
  const belumDiujiItems =
    mainRows.filter((m) => m.preTestStatus === 'BELUM_DIUJI').length +
    supportRows.filter((s) => s.preCheckStatus === 'BELUM_DIUJI').length;

  const readyPercentage =
    totalItems > 0 ? Math.round((passedItems / totalItems) * 1000) / 10 : 0;

  const hasTerkendala = terkendalaItems > 0;
  const hasBelumDiuji = belumDiujiItems > 0;
  const canProceedToStep4 = totalItems > 0 && !hasTerkendala && !hasBelumDiuji;

  const terkendalaCodeList = [
    ...mainRows.filter((m) => m.preTestStatus === 'TERKENDALA').map((m) => m.equipmentCode),
    ...supportRows.filter((s) => s.preCheckStatus === 'TERKENDALA').map((s) => s.name),
  ];

  const handleToggleCatalogMainUnit = (unit: MainEquipmentUnit) => {
    const exists = mainRows.some((r) => r.mainUnitId === unit.id);
    if (exists) {
      setMainRows((prev) => prev.filter((r) => r.mainUnitId !== unit.id));
    } else {
      setMainRows((prev) => [
        ...prev,
        {
          mainUnitId: unit.id,
          equipmentCode: unit.equipmentCode,
          name: unit.name,
          category: unit.category,
          bmnNumber: unit.bmnNumber ?? null,
          photoUrl: unit.photoUrl,
          preTestStatus: 'BELUM_DIUJI',
          preTestNotes: unit.lastNotes || '',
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
          unit: cat.unit,
          photoUrl: cat.photoUrl,
          availableQty: cat.availableQty,
          qtyBrought: Math.min(2, Math.max(1, cat.availableQty)),
          preCheckStatus: 'BELUM_DIUJI',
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

  return (
    <div
      className={`bg-[#f8faff] text-slate-800 font-sans antialiased min-h-screen flex flex-col text-sm transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main
        className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto space-y-6"
        data-purpose="survey-step-container"
      >
        {/* BEGIN: StepperWizard */}
        <section
          className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4"
          data-purpose="survey-wizard-stepper"
        >
          {/* Step 1: Selesai */}
          <Link
            to={`/surveys/${surveyCode}/step1`}
            className="bg-white border border-[#ECEEF2] rounded-2xl p-3.5 flex items-center gap-3 shadow-xs hover:bg-slate-50 transition"
          >
            <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M5 13l4 4L19 7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-wider uppercase text-emerald-700">
                Langkah 1
              </p>
              <p className="text-xs font-semibold text-slate-800 truncate">Lokasi &amp; Tim (✓)</p>
            </div>
          </Link>

          {/* Step 2: Selesai */}
          <Link
            to={`/surveys/${surveyCode}/step2`}
            className="bg-white border border-[#ECEEF2] rounded-2xl p-3.5 flex items-center gap-3 shadow-xs hover:bg-slate-50 transition"
          >
            <div className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  d="M5 13l4 4L19 7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-wider uppercase text-emerald-700">
                Langkah 2
              </p>
              <p className="text-xs font-semibold text-slate-800 truncate">
                Dokumen Surat (✓)
              </p>
            </div>
          </Link>

          {/* Step 3: Katalog Bergambar & Uji Alat (ACTIVE) */}
          <div className="bg-indigo-600 rounded-2xl p-3.5 flex items-center gap-3 shadow-md shadow-indigo-100 text-white">
            <div className="w-7 h-7 rounded-full bg-white/20 text-white font-bold flex items-center justify-center shrink-0 text-xs">
              3
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold tracking-wider uppercase text-indigo-100">
                  Langkah 3
                </span>
                <span className="bg-indigo-500/80 text-[9px] font-bold px-1.5 py-0.5 rounded text-white tracking-wider">
                  AKTIF
                </span>
              </div>
              <p className="text-xs font-bold text-white truncate">Katalog &amp; Uji Alat</p>
            </div>
          </div>

          {/* Step 4: Tinjau & Ajukan */}
          <div className="bg-white border border-[#ECEEF2] rounded-2xl p-3.5 flex items-center gap-3 opacity-60">
            <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-500 font-bold flex items-center justify-center shrink-0 text-xs">
              4
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                Langkah 4
              </p>
              <p className="text-xs font-semibold text-slate-700 truncate">Tinjau &amp; Ajukan</p>
            </div>
          </div>
        </section>
        {/* END: StepperWizard */}

        {/* BEGIN: Title & Explanation with Status Badge */}
        <section
          className="bg-white border border-[#ECEEF2] rounded-2xl p-6 shadow-sm"
          data-purpose="step-header-banner"
        >
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${
                    hasTerkendala || survey?.status === 'POSTPONED'
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  STATUS TIKET: {hasTerkendala ? 'POSTPONED' : survey?.status || 'DRAFT'} (
                  {surveyCode})
                </span>
                <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-medium px-2.5 py-0.5 rounded-full border border-[#ECEEF2]">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                  METEOROLOGI &amp; GEOFISIKA
                </span>
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-medium px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {survey?.locationName || 'Stasiun Meteorologi Kemayoran'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Langkah 3: Pemilihan Katalog Bergambar &amp; Uji Kesiapan Alat
              </h1>
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong className="text-slate-800">Sesuai PRD v2.0:</strong> Setiap alat berstatus
                awal{' '}
                <code className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded font-mono text-[11px]">
                  BELUM_DIUJI
                </code>
                . Seluruh alat wajib diuji fungsi di kantor sebelum diajukan ke Admin. Jika minimal
                1 alat{' '}
                <code className="bg-rose-50 text-rose-700 px-1 py-0.5 rounded font-mono text-[11px]">
                  TERKENDALA
                </code>
                , keberangkatan ditunda (POSTPONED).
              </p>
            </div>

            {/* KPI Summary Bar */}
            <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-4 shrink-0 bg-slate-50/80 p-3 sm:p-4 rounded-xl border border-[#ECEEF2]">
              <div className="text-center px-2 sm:px-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Total Item
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {totalItems} <span className="text-xs font-normal text-slate-500">Jenis</span>
                </p>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  {mainRows.length} Utama + {supportRows.length} Dukung
                </span>
              </div>
              <div className="h-10 w-px bg-slate-200" />
              <div className="text-center px-2 sm:px-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                  Lolos / Siap
                </p>
                <p className="text-lg font-bold text-emerald-600">
                  {passedItems}{' '}
                  <span className="text-xs font-normal text-emerald-500">Item</span>
                </p>
                <span className="text-[10px] text-emerald-600 font-semibold block mt-0.5">
                  {readyPercentage}% Siap
                </span>
              </div>
              <div className="h-10 w-px bg-slate-200" />
              <div className="text-center px-2 sm:px-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                  Terkendala
                </p>
                <p className="text-lg font-bold text-rose-600">
                  {terkendalaItems}{' '}
                  <span className="text-xs font-normal text-rose-400">Item</span>
                </p>
                <span className="text-[10px] text-rose-600 font-semibold block mt-0.5">
                  {terkendalaCodeList[0] || 'Aman (0)'}
                </span>
              </div>
              <div className="h-10 w-px bg-slate-200" />
              <div className="text-center px-2 sm:px-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Belum Diuji
                </p>
                <p className="text-lg font-bold text-slate-700">
                  {belumDiujiItems}{' '}
                  <span className="text-xs font-normal text-slate-400">Item</span>
                </p>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  {belumDiujiItems === 0 ? 'Selesai 100%' : 'Wajib Diuji'}
                </span>
              </div>
            </div>
          </div>
        </section>
        {/* END: Title & Explanation */}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
            {successMsg}
          </div>
        )}

        {/* BEGIN: Catalog Picker Chips for Adding/Replacing Equipment */}
        <section className="bg-white border border-[#ECEEF2] rounded-2xl p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Pilih / Ganti Unit dari Katalog Master Bergambar (db_presurvei)
              </h3>
              <p className="text-[11px] text-slate-500">
                Klik unit katalog di bawah untuk menambahkan atau mengganti alat yang terkendala pada survei ini.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMainRows((prev) =>
                  prev.map((m) => ({
                    ...m,
                    preTestStatus: 'LOLOS',
                    preTestNotes:
                      m.preTestNotes || 'Lolos uji fungsi laboratorium sesuai standar BMKG.',
                  }))
                );
                setSupportRows((prev) =>
                  prev.map((s) => ({
                    ...s,
                    preCheckStatus: 'SIAP',
                    preCheckNotes: s.preCheckNotes || 'Kuantitas fisik perkakas siap dibawa.',
                  }))
                );
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition"
            >
              ✓ Tandai Semua Alat LOLOS / SIAP
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {catalogMain.map((u) => {
              const selected = mainRows.some((r) => r.mainUnitId === u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleToggleCatalogMainUnit(u)}
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    selected
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                      : 'bg-slate-50 text-slate-600 border-[#ECEEF2] hover:bg-slate-100'
                  }`}
                >
                  <img
                    src={u.photoUrl}
                    alt={u.name}
                    className="w-5 h-5 rounded object-contain bg-white border border-[#ECEEF2]"
                  />
                  <span className="font-mono font-bold">{u.equipmentCode}</span>
                  <span className="truncate max-w-[140px]">{u.name}</span>
                  <span>{selected ? '✓' : '+'}</span>
                </button>
              );
            })}
            {catalogSupport.map((c) => {
              const selected = supportRows.some((r) => r.supportCatalogId === c.id);
              return (
                <button
                  key={`sup-${c.id}`}
                  type="button"
                  onClick={() => handleToggleCatalogSupport(c)}
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    selected
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-slate-50 text-slate-600 border-[#ECEEF2] hover:bg-slate-100'
                  }`}
                >
                  <img
                    src={c.photoUrl}
                    alt={c.name}
                    className="w-5 h-5 rounded object-contain bg-white border border-[#ECEEF2]"
                  />
                  <span className="truncate max-w-[150px]">{c.name}</span>
                  <span className="text-[10px] font-mono">({c.availableQty} {c.unit})</span>
                  <span>{selected ? '✓' : '+'}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* BEGIN: TABLE A - ALAT UTAMA */}
        <section
          className="bg-white border border-[#ECEEF2] rounded-2xl overflow-hidden shadow-sm space-y-0"
          data-purpose="table-a-primary-equipment"
        >
          <div className="p-5 border-b border-[#ECEEF2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-white">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                  A
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Alat Utama (Sensor / Elektronik / Laptop)
                </h2>
                <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                  1 Alat = 1 Kode Unik
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Catatan: 1 Unit Fisik = 1 Kode Unik. Nomor BMN bersifat opsional. Setiap alat wajib
                dilakukan uji fungsi sebelum berangkat.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-white border border-[#ECEEF2] px-3 py-1.5 rounded-lg shrink-0">
              <svg
                className="w-4 h-4 text-indigo-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
              {mainRows.length} Unit Terdaftar
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-slate-50/75 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-20 text-center">Foto (48x48)</th>
                  <th className="py-3 px-3 w-36">Kode Unik</th>
                  <th className="py-3 px-3 min-w-[200px]">Nama &amp; Kategori</th>
                  <th className="py-3 px-3 w-40">Nomor BMN (Opsional)</th>
                  <th className="py-3 px-3 w-72">Hasil Uji Pra-Survei</th>
                  <th className="py-3 px-4 min-w-[220px]">Catatan Hasil / Kendala</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mainRows.map((row, idx) => {
                  const isTerkendala = row.preTestStatus === 'TERKENDALA';
                  const isLolos = row.preTestStatus === 'LOLOS';

                  return (
                    <tr
                      key={row.mainUnitId}
                      className={
                        isTerkendala
                          ? 'bg-rose-50/40 hover:bg-rose-50/60 transition-colors'
                          : 'hover:bg-slate-50/70 transition-colors'
                      }
                    >
                      <td className="py-3.5 px-4 text-center">
                        <div className="w-12 h-12 mx-auto rounded-lg border border-[#ECEEF2] bg-slate-100 flex items-center justify-center overflow-hidden p-1 shadow-xs">
                          <img
                            src={row.photoUrl}
                            alt={row.name}
                            className="w-10 h-10 object-contain"
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center font-mono font-bold text-xs px-2 py-1 rounded border ${
                            isTerkendala
                              ? 'bg-rose-100 text-rose-700 border-rose-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}
                        >
                          {row.equipmentCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-bold text-slate-900 leading-snug">{row.name}</p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="inline-block px-2 py-0.5 text-[10px] font-medium text-slate-700 bg-slate-100 rounded-full border border-[#ECEEF2]">
                            Kategori: {row.category}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        {row.bmnNumber ? (
                          <span className="font-mono text-[11px] font-semibold text-slate-700 bg-slate-50 px-2 py-1 rounded border border-[#ECEEF2] inline-block">
                            {row.bmnNumber}
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">
                            - (Kosong / Opsional)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1 cursor-pointer text-slate-600 text-[11px]">
                              <input
                                type="radio"
                                name={`main-test-${row.mainUnitId}`}
                                checked={row.preTestStatus === 'BELUM_DIUJI'}
                                onChange={() =>
                                  setMainRows((prev) =>
                                    prev.map((m, i) =>
                                      i === idx ? { ...m, preTestStatus: 'BELUM_DIUJI' } : m
                                    )
                                  )
                                }
                                className="text-slate-500 focus:ring-0 w-3.5 h-3.5"
                              />
                              <span>Belum Diuji</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer text-emerald-700 font-semibold text-[11px]">
                              <input
                                type="radio"
                                name={`main-test-${row.mainUnitId}`}
                                checked={row.preTestStatus === 'LOLOS'}
                                onChange={() =>
                                  setMainRows((prev) =>
                                    prev.map((m, i) =>
                                      i === idx ? { ...m, preTestStatus: 'LOLOS' } : m
                                    )
                                  )
                                }
                                className="text-emerald-600 focus:ring-0 w-3.5 h-3.5"
                              />
                              <span>Lolos</span>
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer text-rose-700 font-bold text-[11px]">
                              <input
                                type="radio"
                                name={`main-test-${row.mainUnitId}`}
                                checked={row.preTestStatus === 'TERKENDALA'}
                                onChange={() =>
                                  setMainRows((prev) =>
                                    prev.map((m, i) =>
                                      i === idx ? { ...m, preTestStatus: 'TERKENDALA' } : m
                                    )
                                  )
                                }
                                className="text-rose-600 focus:ring-0 w-3.5 h-3.5"
                              />
                              <span>Terkendala</span>
                            </label>
                          </div>

                          {isLolos && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              ✓ LOLOS UJI KANTOR
                            </span>
                          )}
                          {isTerkendala && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-rose-600 px-2 py-0.5 rounded shadow-xs">
                              ✕ TERKENDALA (PICU POSTPONED)
                            </span>
                          )}
                          {row.preTestStatus === 'BELUM_DIUJI' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-[#ECEEF2]">
                              BELUM DIUJI
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="text"
                          value={row.preTestNotes}
                          onChange={(e) =>
                            setMainRows((prev) =>
                              prev.map((m, i) =>
                                i === idx ? { ...m, preTestNotes: e.target.value } : m
                              )
                            )
                          }
                          placeholder={
                            isTerkendala
                              ? 'Wajib isi rincian kendala alat...'
                              : 'Catatan hasil kalibrasi / uji fungsi...'
                          }
                          className={`w-full text-xs rounded-lg px-2.5 py-1.5 border ${
                            isTerkendala
                              ? 'bg-white border-rose-300 text-rose-800'
                              : 'bg-slate-50 border-[#ECEEF2] text-slate-800'
                          }`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
        {/* END: TABLE A */}

        {/* BEGIN: TABLE B - ALAT PENDUKUNG */}
        <section
          className="bg-white border border-[#ECEEF2] rounded-2xl overflow-hidden shadow-sm space-y-0"
          data-purpose="table-b-supporting-equipment"
        >
          <div className="p-5 border-b border-[#ECEEF2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 to-white">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                  B
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Alat Pendukung (Perkakas Lapangan)
                </h2>
                <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                  Tanpa Kode Unik, Per Jumlah Unit
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Catatan: Dicatat per kuantitas unit (1 &lt;= qtyBrought &lt;= availableQty). Stok
                tersedia di gudang akan dipotong saat keberangkatan disetujui Admin.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-white border border-[#ECEEF2] px-3 py-1.5 rounded-lg shrink-0">
              {supportRows.length} Kategori Perkakas Terdaftar
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-slate-50/75 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4 w-20 text-center">Foto (48x48)</th>
                  <th className="py-3 px-3 min-w-[220px]">Nama Perkakas</th>
                  <th className="py-3 px-3 w-24 text-center">Satuan</th>
                  <th className="py-3 px-3 w-36 text-center">Stok Gudang (availableQty)</th>
                  <th className="py-3 px-3 w-40 text-center">Jumlah Dibawa (qtyBrought)</th>
                  <th className="py-3 px-4 w-64">Ceklis Kesiapan (preCheckStatus)</th>
                  <th className="py-3 px-4 min-w-[180px]">Catatan Perkakas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {supportRows.map((row, idx) => (
                  <tr key={row.supportCatalogId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-center">
                      <div className="w-12 h-12 mx-auto rounded-lg border border-[#ECEEF2] bg-slate-100 flex items-center justify-center overflow-hidden p-1 shadow-xs">
                        <img
                          src={row.photoUrl}
                          alt={row.name}
                          className="w-10 h-10 object-contain"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <p className="font-bold text-slate-900 leading-snug">{row.name}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Perkakas operasional lapangan BMKG
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="inline-block px-2.5 py-0.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded-md border border-[#ECEEF2]">
                        {row.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-xs text-slate-700 bg-slate-100 px-3 py-1 rounded-md border border-[#ECEEF2]">
                        {row.availableQty} {row.unit}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white shadow-xs overflow-hidden">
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
                              prev.map((s, i) => (i === idx ? { ...s, qtyBrought: val } : s))
                            );
                          }}
                          className="w-14 text-center text-xs font-bold text-indigo-700 py-1 px-1 border-0 focus:ring-0 focus:outline-none"
                        />
                        <span className="px-2 py-1 bg-indigo-50 text-indigo-700 text-[10px] font-semibold border-l border-[#ECEEF2]">
                          {row.unit}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1 cursor-pointer text-slate-600 text-[11px]">
                            <input
                              type="radio"
                              name={`sup-chk-${row.supportCatalogId}`}
                              checked={row.preCheckStatus === 'BELUM_DIUJI'}
                              onChange={() =>
                                setSupportRows((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, preCheckStatus: 'BELUM_DIUJI' } : s
                                  )
                                )
                              }
                              className="text-slate-400 focus:ring-0 w-3.5 h-3.5"
                            />
                            <span>Belum Diuji</span>
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer text-emerald-700 font-bold text-[11px]">
                            <input
                              type="radio"
                              name={`sup-chk-${row.supportCatalogId}`}
                              checked={row.preCheckStatus === 'SIAP'}
                              onChange={() =>
                                setSupportRows((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, preCheckStatus: 'SIAP' } : s
                                  )
                                )
                              }
                              className="text-emerald-600 focus:ring-0 w-3.5 h-3.5"
                            />
                            <span>SIAP</span>
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer text-rose-700 font-bold text-[11px]">
                            <input
                              type="radio"
                              name={`sup-chk-${row.supportCatalogId}`}
                              checked={row.preCheckStatus === 'TERKENDALA'}
                              onChange={() =>
                                setSupportRows((prev) =>
                                  prev.map((s, i) =>
                                    i === idx ? { ...s, preCheckStatus: 'TERKENDALA' } : s
                                  )
                                )
                              }
                              className="text-rose-600 focus:ring-0 w-3.5 h-3.5"
                            />
                            <span>Terkendala</span>
                          </label>
                        </div>
                        {row.preCheckStatus === 'SIAP' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            ✓ SIAP DIBAWA ({row.qtyBrought} {row.unit.toUpperCase()})
                          </span>
                        )}
                        {row.preCheckStatus === 'TERKENDALA' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-rose-600 px-2 py-0.5 rounded">
                            ✕ TERKENDALA (PICU POSTPONED)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <input
                        type="text"
                        value={row.preCheckNotes}
                        onChange={(e) =>
                          setSupportRows((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, preCheckNotes: e.target.value } : s
                            )
                          )
                        }
                        placeholder="Catatan kesiapan perkakas..."
                        className="w-full text-xs rounded-lg px-2.5 py-1.5 bg-slate-50 border border-[#ECEEF2] text-slate-800"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        {/* END: TABLE B */}

        {/* BEGIN: POSTPONED RULE CALLOUT BANNER */}
        {hasTerkendala ? (
          <section
            className="bg-amber-50 border border-amber-300 rounded-2xl p-5 shadow-sm"
            data-purpose="guard-condition-banner"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                ⚠️
              </div>
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-amber-900 tracking-tight">
                    ⚠️ Aturan Keberangkatan PRD v2.0 (Guard Condition):
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-200 text-amber-900">
                    SOP BLOKIR PENGAJUAN
                  </span>
                </div>
                <p className="text-xs text-amber-900/90 leading-relaxed">
                  Seluruh alat yang dipilih wajib diuji di kantor (tidak boleh ada yang{' '}
                  <span className="font-bold underline">BELUM_DIUJI</span>). Karena terdapat{' '}
                  <strong>{terkendalaItems} alat berstatus TERKENDALA</strong> (
                  <span className="font-mono font-bold bg-amber-100 px-1 py-0.5 rounded">
                    {terkendalaCodeList.join(', ')}
                  </span>
                  ), tiket tidak dapat diajukan ke Admin. Keberangkatan survei harus{' '}
                  <strong>DITUNDA (POSTPONED)</strong> sampai unit diperbaiki atau diganti dengan
                  unit lain yang tersedia di katalog.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section
            className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 shadow-sm"
            data-purpose="guard-condition-banner"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                ✓
              </div>
              <div className="space-y-1 flex-1">
                <h3 className="text-sm font-bold text-emerald-900">
                  {canProceedToStep4
                    ? '✓ Seluruh Alat Lolos Uji Kesiapan (100% LOLOS / SIAP)'
                    : 'Silakan selesaikan pengujian seluruh peralatan yang masih berstatus BELUM_DIUJI'}
                </h3>
                <p className="text-xs text-emerald-800">
                  {canProceedToStep4
                    ? 'Tidak ada peralatan yang terkendala. Anda dapat melanjutkan ke Langkah 4 (Tinjau & Ajukan ke Admin).'
                    : `Masih terdapat ${belumDiujiItems} item berstatus BELUM_DIUJI.`}
                </p>
              </div>
            </div>
          </section>
        )}
        {/* END: POSTPONED RULE CALLOUT BANNER */}

        {/* BEGIN: NavigationFooter */}
        <footer
          className="bg-white border border-[#ECEEF2] rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          data-purpose="step-actions-footer"
        >
          <Link
            to={`/surveys/${surveyCode}/step2`}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-[#ECEEF2] text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition-colors shadow-xs order-2 sm:order-1"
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
                  ? 'bg-amber-500 hover:bg-amber-600 shadow-amber-200'
                  : 'bg-slate-700 hover:bg-slate-800'
              }`}
            >
              <span>
                {hasTerkendala
                  ? '⚠️ Simpan sebagai Ditunda (POSTPONED)'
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
                  : 'bg-slate-200 border border-slate-300 text-slate-400 cursor-not-allowed'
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
        {/* END: NavigationFooter */}
      </main>
    </div>
  );
};

export default Step3EquipmentTest;
