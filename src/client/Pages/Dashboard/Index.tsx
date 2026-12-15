import React, { useEffect, useState } from 'react';
import { Link } from '../../portal/portalRouter';
import DashboardSurveyMap from '../../components/DashboardSurveyMap';
import { useAuth } from '../../context/AuthContext';
import { usePortal } from '../../context/PortalContext';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import StatusBadge from '../../components/StatusBadge';
import {
  DashboardKPI,
  MainEquipmentUnit,
  parseSurveyMatras,
  Station,
  Survey,
  isRevisionStatus,
} from '../../types/domain';

type FilterTab = 'ALL' | 'ACTION_NEEDED' | 'ON_SURVEY' | 'REVISION_POSTPONED';
export const DashboardIndex: React.FC = () => {
  const { user } = useAuth();
  const { isAdminPortal } = usePortal();
  const { isSidebarOpen } = useSidebar();

  const [kpi, setKpi] = useState<DashboardKPI>({
    draftAndPostponed: 1,
    waitingAdminVerify: 1,
    onSurvey: 1,
    returnedAndCompleted: 0,
    revisionRequired: 1,
    total: 4,
  });
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [mainUnits, setMainUnits] = useState<MainEquipmentUnit[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    setLoading(true);
    fetch('/api/dashboard', { credentials: 'include' })
      .then((res) => res.json())
      .then(
        (data: {
          kpi?: DashboardKPI;
          surveys?: Survey[];
          mainUnits?: MainEquipmentUnit[];
          stations?: Station[];
        }) => {
          if (data.kpi) setKpi(data.kpi);
          if (data.surveys) setSurveys(data.surveys);
          if (data.mainUnits) setMainUnits(data.mainUnits);
          if (data.stations) setStations(data.stations);
        }
      )
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const formatDateRange = (dep: string, ret: string) => {
    const d1 = new Date(dep).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const d2 = new Date(ret).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    return `${d1} – ${d2}`;
  };

  const getDomainTag = (survey: Survey) => {
    const div = (survey.division || 'METEOROLOGI').toUpperCase();
    if (div === 'GEOFISIKA') {
      return {
        label: 'GEOFISIKA',
        cls: 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
      };
    }
    if (div === 'KLIMATOLOGI') {
      return {
        label: 'KLIMATOLOGI',
        cls: 'bg-purple-100 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300',
      };
    }
    return {
      label: 'METEOROLOGI',
      cls: 'bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300',
    };
  };

  const filteredSurveys = surveys.filter((s) => {
    const matchesSearch =
      !searchQuery.trim() ||
      s.surveyCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.locationName.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (activeTab === 'ACTION_NEEDED') {
      return (
        s.status === 'WAITING_ADMIN_VERIFY' ||
        s.status === 'POSTPONED' ||
        isRevisionStatus(s.status)
      );
    }
    if (activeTab === 'ON_SURVEY') {
      return s.status === 'ON_SURVEY';
    }
    if (activeTab === 'REVISION_POSTPONED') {
      return s.status === 'POSTPONED' || isRevisionStatus(s.status) || s.status === 'DRAFT';
    }
    return true;
  });

  const actionNeededCount = surveys.filter(
    (s) =>
      s.status === 'WAITING_ADMIN_VERIFY' ||
      s.status === 'POSTPONED' ||
      isRevisionStatus(s.status)
  ).length;

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased min-h-screen flex flex-col transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      {/* Left Sidebar + Slim Top Header */}
      <NavbarCanto searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0">
        <div className="p-6 xl:p-8 space-y-6 max-w-7xl w-full mx-auto">
          {/* Header Greeting & Ajukan Button */}
          <section
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            data-purpose="greeting-header"
          >
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl xl:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  Halo, {user.name}
                </h2>
                <span className="text-xl">👋</span>
                <span className="ml-1 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/60 dark:border-indigo-500/30 rounded-full font-mono">
                  Role: {user.role} (
                  {user.role === 'ADMIN'
                    ? 'Verifikator & Pengelola Katalog'
                    : 'Ketua Tim / Penguji Survei'}
                  ) | NIP: {user.nip}
                </span>
              </div>
              <p className="text-xs xl:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-3xl leading-relaxed">
                Direktorat Seismologi Teknik, Geofisika Potensial, dan Tanda Waktu BMKG. Pastikan seluruh berkas pra-survei lengkap dan rekonsiliasi alat divalidasi.
              </p>
            </div>
            {!isAdminPortal && (
              <Link
                to="/portal/user/surveys/create/step1"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-xs tracking-wide shadow-md shadow-indigo-600/20 hover:bg-indigo-700 dark:hover:bg-indigo-500 active:scale-[0.98] transition shrink-0"
              >
                <svg
                  className="w-4 h-4 stroke-[2.5]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Ajukan Survei Baru
              </Link>
            )}
          </section>

          {/* BEGIN: 4 Dynamic KPI Stat Cards */}
          <section
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
            data-purpose="summary-stats"
          >
            {/* Card 1: Draf & Ditunda */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 xl:p-5 shadow-sm min-w-0 overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                  Draf &amp; Ditunda
                </span>
                <div className="w-8 h-8 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-500 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3 min-w-0">
                <div className="flex items-baseline gap-1.5 shrink-0">
                  <span className="text-2xl xl:text-3xl font-black text-slate-900 dark:text-slate-100">
                    {kpi.draftAndPostponed}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                    berkas
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 whitespace-nowrap max-w-full truncate">
                  Draf &amp; Ditunda
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-amber-400 h-full rounded-full" style={{ width: '35%' }} />
              </div>
            </div>

            {/* Card 2: Menunggu Verifikasi Admin */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 xl:p-5 shadow-sm min-w-0 overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                  Menunggu Verifikasi Admin
                </span>
                <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3 min-w-0">
                <div className="flex items-baseline gap-1.5 shrink-0">
                  <span className="text-2xl xl:text-3xl font-black text-slate-900 dark:text-slate-100">
                    {kpi.waitingAdminVerify}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                    survei
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 whitespace-nowrap max-w-full truncate">
                  Menunggu Verifikasi
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-indigo-600 dark:bg-indigo-500 h-full rounded-full" style={{ width: '60%' }} />
              </div>
            </div>

            {/* Card 3: Sedang Survei di Lapangan */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 xl:p-5 shadow-sm min-w-0 overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                  Sedang Survei di Lapangan
                </span>
                <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3 min-w-0">
                <div className="flex items-baseline gap-1.5 shrink-0">
                  <span className="text-2xl xl:text-3xl font-black text-slate-900 dark:text-slate-100">
                    {kpi.onSurvey}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                    ekspedisi
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 whitespace-nowrap max-w-full truncate">
                  Di Lapangan
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: '100%' }} />
              </div>
            </div>

            {/* Card 4: Ceklis Kembali & Selesai */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 xl:p-5 shadow-sm min-w-0 overflow-hidden">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">
                  Ceklis Kembali &amp; Selesai
                </span>
                <div className="w-8 h-8 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3 min-w-0">
                <div className="flex items-baseline gap-1.5 shrink-0">
                  <span className="text-2xl xl:text-3xl font-black text-slate-900 dark:text-slate-100">
                    {kpi.returnedAndCompleted}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                    survei
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 whitespace-nowrap max-w-full truncate">
                  Selesai &amp; Kembali
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
          </section>
          {/* END: Stat Cards */}

          {/* BEGIN: Survey Stations Distribution & Calibration Map Widget */}
          <section
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden"
            data-purpose="survey-distribution-map"
          >
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-100 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shadow-sm">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                      Peta Sebaran Lokasi Survei BMKG
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold whitespace-nowrap">
                      {surveys.length} Titik Survei
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Klik pin lokasi pada peta untuk melihat detail status atau membuka tiket survei.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Peta Interaktif
                </span>
              </div>
            </div>

            <DashboardSurveyMap surveys={surveys} heightClass="h-80" />
          </section>
          {/* END: Survey Stations Distribution & Calibration Map Widget */}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* BEGIN: Left Column (Survei List & Filters) */}
            <div className="lg:col-span-8 space-y-4">
              {/* Filter Tabs Bar */}
              <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('ALL')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition border ${
                      activeTab === 'ALL'
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold border-indigo-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    Semua ({surveys.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ACTION_NEEDED')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition border ${
                      activeTab === 'ACTION_NEEDED'
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold border-indigo-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    Menunggu Tindakan ({actionNeededCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ON_SURVEY')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition border ${
                      activeTab === 'ON_SURVEY'
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold border-indigo-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    Sedang Survei ({kpi.onSurvey})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('REVISION_POSTPONED')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition border ${
                      activeTab === 'REVISION_POSTPONED'
                        ? 'bg-indigo-600 text-white shadow-sm font-semibold border-indigo-600'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    Revisi &amp; Ditunda ({kpi.draftAndPostponed + kpi.revisionRequired})
                  </button>
                </div>

                <div className="flex items-center gap-2 pr-2 self-end sm:self-auto text-xs text-slate-500 dark:text-slate-400">
                  <span>Urutkan:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1">
                    Terbaru
                  </span>
                </div>
              </div>

              {/* Survey Ticket Cards */}
              {loading ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Memuat daftar tiket survei...
                </div>
              ) : filteredSurveys.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Tidak ada tiket survei yang cocok dengan filter saat ini.
                </div>
              ) : (
                filteredSurveys.map((survey) => {
                  const domain = getDomainTag(survey);
                  const matrasList = parseSurveyMatras(survey.matras);
                  const mandatoryDocsCount = (survey.documents || []).filter(
                    (d) =>
                      d.isUploaded &&
                      (d.docType === 'APPROVAL_LETTER' || d.docType === 'BMN_EXIT_PERMIT')
                  ).length;

                  return (
                    <article
                      key={survey.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${domain.cls}`}
                          >
                            {domain.label}
                          </span>
                          {matrasList.map((m) => (
                            <span
                              key={m}
                              className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold"
                            >
                              {m}
                            </span>
                          ))}
                          <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-bold font-mono">
                            {survey.surveyCode}
                          </span>
                        </div>
                        <StatusBadge status={survey.status} plannedDeparture={survey.plannedDeparture} />
                      </div>

                      <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                        {survey.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <svg
                            className="w-4 h-4 text-slate-400 dark:text-slate-500"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                            />
                            <path
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                            />
                          </svg>
                          <span>
                            {[survey.district, survey.city, survey.province]
                              .filter(Boolean)
                              .join(', ') || survey.locationName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <svg
                            className="w-4 h-4 text-slate-400 dark:text-slate-500"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                            />
                          </svg>
                          {formatDateRange(survey.plannedDeparture, survey.plannedReturn)}
                        </div>
                      </div>

                      {/* Contextual Footer & Action Buttons */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
                        {survey.status === 'ON_SURVEY' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                              <svg
                                className="w-4 h-4 text-emerald-500"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  d="M5 13l4 4L19 7"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2.5"
                                />
                              </svg>
                              Tim sedang berada di lapangan
                            </div>
                            <div className="flex items-center gap-2">
                              <Link
                                to={`/surveys/${survey.surveyCode}/approved`}
                                className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl border border-slate-200 dark:border-slate-700 transition flex items-center gap-1.5"
                              >
                                Status Berangkat
                              </Link>
                              <Link
                                to={`/surveys/${survey.surveyCode}/print-checklist`}
                                className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl border border-slate-200 dark:border-slate-700 transition flex items-center gap-1.5"
                              >
                                <svg
                                  className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                  />
                                </svg>
                                Cetak Ceklis A4
                              </Link>
                              {!isAdminPortal && (
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/return-checklist`}
                                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                                >
                                  Isi Ceklis Alat Kembali
                                </Link>
                              )}
                            </div>
                          </>
                        )}

                        {survey.status === 'WAITING_ADMIN_VERIFY' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-indigo-700 dark:text-indigo-300 font-semibold">
                              <svg
                                className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400"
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
                              {mandatoryDocsCount}/2 Surat Wajib Terunggah • 100% Alat Lolos Uji
                            </div>
                            <div className="flex items-center gap-2">
                              <Link
                                to={
                                  isAdminPortal
                                    ? `/portal/admin/verification/${survey.surveyCode}`
                                    : `/portal/user/surveys/${survey.surveyCode}/step4`
                                }
                                className={`px-4 py-2 font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 ${
                                  isAdminPortal
                                    ? 'bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white'
                                    : 'bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {isAdminPortal
                                  ? 'Buka Verifikasi Admin'
                                  : 'Lihat Tinjauan Pengajuan'}
                              </Link>
                            </div>
                          </>
                        )}

                        {survey.status === 'POSTPONED' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300 font-semibold">
                              <svg
                                className="w-4 h-4 text-amber-500 dark:text-amber-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                />
                              </svg>
                              1 Alat Utama terkendala saat uji fungsi, keberangkatan ditunda
                            </div>
                            {!isAdminPortal ? (
                              <Link
                                to={`/portal/user/surveys/${survey.surveyCode}/step3`}
                                className="px-4 py-2 bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                              >
                                Perbarui Uji Alat
                              </Link>
                            ) : (
                              <span className="px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
                                Menunggu Perbaikan Tim Survei
                              </span>
                            )}
                          </>
                        )}

                        {isRevisionStatus(survey.status) && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-semibold">
                              <svg
                                className="w-4 h-4 text-rose-500 dark:text-rose-400"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                />
                              </svg>
                              Admin: {survey.revisionNotes || 'Surat Izin BMN perlu diunggah ulang'}
                            </div>
                            {!isAdminPortal ? (
                              <Link
                                to={`/portal/user/surveys/${survey.surveyCode}/revision`}
                                className="px-4 py-2 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                              >
                                Lihat Catatan Revisi Admin
                              </Link>
                            ) : (
                              <span className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 text-[11px] font-semibold">
                                Menunggu Revisi Petugas
                              </span>
                            )}
                          </>
                        )}

                        {survey.status === 'DRAFT' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-semibold">
                              <span>
                                {isAdminPortal
                                  ? `Surat wajib terunggah: ${mandatoryDocsCount}/2 • Draf sedang dilengkapi Petugas`
                                  : `Surat wajib terunggah: ${mandatoryDocsCount}/2 • Lanjutkan pengisian wizard`}
                              </span>
                            </div>
                            {!isAdminPortal && (
                              <div className="flex items-center gap-2">
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/step1`}
                                  className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold text-xs rounded-xl transition"
                                >
                                  Langkah 1 (Lokasi)
                                </Link>
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/step2`}
                                  className="px-3.5 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold text-xs rounded-xl transition"
                                >
                                  Langkah 2 (Surat)
                                </Link>
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/step3`}
                                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl transition"
                                >
                                  Langkah 3 (Uji Alat)
                                </Link>
                              </div>
                            )}
                          </>
                        )}

                        {(survey.status === 'RETURN_CHECKED' || survey.status === 'COMPLETED') && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                              <span>
                                {survey.status === 'COMPLETED'
                                  ? 'Siklus survei selesai & inventaris terekonsiliasi'
                                  : 'Ceklis kembali terisi • Menunggu konfirmasi Admin'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={`?surveyCode=${encodeURIComponent(
                                  survey.surveyCode
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-4 py-2 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 font-semibold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
                              >
                                Pasca-Survei / Arsip Laporan →
                              </a>
                              {isAdminPortal ? (
                                <Link
                                  to={`/portal/admin/surveys/${survey.surveyCode}/confirm-return`}
                                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                                >
                                  {survey.status === 'COMPLETED'
                                    ? 'Lihat Rekap Rekonsiliasi'
                                    : 'Konfirmasi Pengembalian (Admin)'}
                                </Link>
                              ) : (
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/print-checklist`}
                                  className="px-4 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
                                >
                                  Cetak Ceklis A4
                                </Link>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
            {/* END: Left Column */}

            {/* BEGIN: Right Column (Widgets) */}
            <div className="lg:col-span-4 space-y-5">
              {/* Widget 1: Informasi Kategori Udara */}
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3.5"
                data-purpose="widget-info-udara"
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </span>
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100">
                    Informasi Kategori Udara
                  </h4>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700/80 rounded-xl p-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Jadwal inspeksi AWS dan kalibrasi instrumen lapangan wajib melampirkan 2 dokumen surat resmi yang terverifikasi Admin sebelum keberangkatan.
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    Prioritas Pengujian Sensor
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[11px]">
                    Normal
                  </span>
                </div>
              </div>

              {/* Widget 2: Alur Pra-Survei (Stepper) */}
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
                data-purpose="widget-alur-pra-survei"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 tracking-wide">
                    Alur Pra-Survei BMKG
                  </h4>
                  <span className="text-[10px] font-mono font-medium text-slate-400 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                    SOP BMKG-04 v2.0
                  </span>
                </div>
                <div className="space-y-4 relative pl-1">
                  <div className="flex items-start gap-3 relative">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center shrink-0 text-xs font-bold z-10">
                      ✓
                    </div>
                    <div className="absolute left-3 top-6 w-[2px] h-6 bg-slate-200 dark:bg-slate-700 -ml-px" />
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                        1. Lokasi Peta, Jadwal &amp; Tim
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        Penetapan koordinat stasiun, jadwal, dan personel
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 relative">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center shrink-0 text-xs font-bold z-10">
                      ✓
                    </div>
                    <div className="absolute left-3 top-6 w-[2px] h-6 bg-slate-200 dark:bg-slate-700 -ml-px" />
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                        2. Upload 2 Surat
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        Surat persetujuan &amp; izin BMN - otomatis terceklis
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 relative">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-500/40 flex items-center justify-center shrink-0 text-xs font-extrabold z-10">
                      3
                    </div>
                    <div className="absolute left-3 top-6 w-[2px] h-6 bg-slate-200 dark:bg-slate-700 -ml-px" />
                    <div>
                      <p className="text-xs font-bold text-indigo-700 dark:text-indigo-300 leading-tight flex items-center gap-1.5">
                        3. Katalog Bergambar &amp; Uji Alat
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 dark:bg-indigo-400" />
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        100% alat utama &amp; pendukung wajib lolos uji
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-xs font-semibold z-10">
                      4
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 dark:text-slate-400 leading-tight">
                        4. Verifikasi Admin &amp; Berangkat
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        Persetujuan tiket, survei lapangan, dan ceklis fisik kembali
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Widget 3: Status Uji Kalibrasi Alat */}
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4"
                data-purpose="widget-status-kalibrasi"
              >
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-indigo-600 dark:text-indigo-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                    />
                  </svg>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100">
                    Status Katalog Alat Utama
                  </h4>
                </div>
                <div className="space-y-3 divide-y divide-slate-100 dark:divide-slate-800">
                  {mainUnits.slice(0, 4).map((unit) => (
                    <div key={unit.id} className="flex items-center justify-between pt-2">
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                          {unit.name}
                        </p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                          {unit.equipmentCode} {unit.bmnNumber ? `• BMN: ${unit.bmnNumber}` : ''}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                          unit.availability === 'TERSEDIA'
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-500/30'
                        }`}
                      >
                        {unit.availability}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* END: Right Column */}
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardIndex;
