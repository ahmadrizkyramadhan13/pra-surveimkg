import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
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
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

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
      return { label: 'GEOFISIKA', cls: 'bg-emerald-100 text-emerald-700' };
    }
    if (div === 'KLIMATOLOGI') {
      return { label: 'KLIMATOLOGI', cls: 'bg-purple-100 text-purple-700' };
    }
    return { label: 'METEOROLOGI', cls: 'bg-blue-100 text-blue-700' };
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
      className={`bg-[#f8fafc] text-slate-800 font-sans antialiased min-h-screen flex flex-col transition-all duration-300 ease-in-out ${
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
                <h2 className="text-xl xl:text-2xl font-black text-slate-900 tracking-tight">
                  Halo, {user.name}
                </h2>
                <span className="text-xl">👋</span>
                <span className="ml-1 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-indigo-700 bg-indigo-50 border border-indigo-200/60 rounded-full font-mono">
                  Role: {user.role} (
                  {user.role === 'ADMIN'
                    ? 'Verifikator & Pengelola Katalog'
                    : 'Ketua Tim / Penguji Survei'}
                  ) | NIP: {user.nip}
                </span>
              </div>
              <p className="text-xs xl:text-sm text-slate-500 mt-1 max-w-3xl leading-relaxed">
                Direktorat Seismologi Teknik, Geofisika Potensial, dan Tanda Waktu BMKG. Pastikan seluruh berkas pra-survei lengkap dan rekonsiliasi alat divalidasi.
              </p>
            </div>
            <Link
              to="/surveys/create/step1"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-xs tracking-wide shadow-md shadow-indigo-600/20 hover:bg-indigo-700 active:scale-[0.98] transition shrink-0"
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
          </section>

          {/* BEGIN: 4 Dynamic KPI Stat Cards */}
          <section className="grid grid-cols-1 md:grid-cols-4 gap-5" data-purpose="summary-stats">
            {/* Card 1: Draf & Ditunda */}
            <div className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-600">Draf &amp; Ditunda</span>
                <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center">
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
              <div className="flex items-baseline justify-between mb-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900">
                    {kpi.draftAndPostponed}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">berkas</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 tracking-wider">
                  DRAFT / POSTPONED
                </span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-amber-400 h-full rounded-full" style={{ width: '35%' }} />
              </div>
            </div>

            {/* Card 2: Menunggu Verifikasi Admin */}
            <div className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-600">Menunggu Verifikasi Admin</span>
                <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-500 flex items-center justify-center">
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
              <div className="flex items-baseline justify-between mb-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900">
                    {kpi.waitingAdminVerify}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">survei</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 tracking-wider">
                  WAITING_ADMIN_VERIFY
                </span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full rounded-full" style={{ width: '60%' }} />
              </div>
            </div>

            {/* Card 3: Sedang Survei di Lapangan */}
            <div className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-600">Sedang Survei di Lapangan</span>
                <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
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
              <div className="flex items-baseline justify-between mb-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900">{kpi.onSurvey}</span>
                  <span className="text-xs font-semibold text-slate-400">ekspedisi</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 tracking-wider">
                  ON_SURVEY
                </span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: '100%' }} />
              </div>
            </div>

            {/* Card 4: Ceklis Kembali & Selesai */}
            <div className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-600">Ceklis Kembali &amp; Selesai</span>
                <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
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
              <div className="flex items-baseline justify-between mb-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900">
                    {kpi.returnedAndCompleted}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">survei</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 tracking-wider">
                  RETURN_CHECKED / COMPLETED
                </span>
              </div>
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
          </section>
          {/* END: Stat Cards */}

          {/* BEGIN: Survey Stations Distribution & Calibration Map Widget */}
          <section
            className="bg-white border border-[#ECEEF2] rounded-2xl shadow-sm overflow-hidden"
            data-purpose="survey-distribution-map"
          >
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm">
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
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-slate-900 tracking-tight">
                      Peta Sebaran Survei &amp; Status Operasional Stasiun BMKG
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-mono text-[10px] font-bold">
                      Leaflet.js &amp; OSM Maritim ({stations.length || 4} Stasiun)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Wilayah Pantauan: Teluk Jakarta, Kepulauan Seribu, Kemayoran &amp; Bogor (6°05&apos;S, 106°50&apos;E)
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Mode: Windy Marine Currents &amp; Wind Vector
                </span>
              </div>
            </div>

            <div className="relative w-full h-72 bg-[#0d2238] overflow-hidden select-none">
              <svg
                className="absolute inset-0 w-full h-full opacity-60"
                preserveAspectRatio="none"
                viewBox="0 0 1000 320"
              >
                <defs>
                  <linearGradient id="seaGrad" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="#081b2e" />
                    <stop offset="60%" stopColor="#0b2b48" />
                    <stop offset="100%" stopColor="#083344" />
                  </linearGradient>
                  <pattern height="40" id="mapGrid" patternUnits="userSpaceOnUse" width="50">
                    <path
                      d="M 50 0 L 0 0 0 40"
                      fill="none"
                      stroke="rgba(255,255,255,0.05)"
                      strokeWidth="1"
                    />
                  </pattern>
                </defs>
                <rect fill="url(#seaGrad)" height="320" width="1000" />
                <rect fill="url(#mapGrid)" height="320" width="1000" />
                <path
                  d="M 0,260 Q 150,250 280,240 T 480,225 T 680,250 T 880,270 L 1000,285 L 1000,320 L 0,320 Z"
                  fill="#1e293b"
                  stroke="#334155"
                  strokeWidth="2"
                />
                <ellipse cx="360" cy="110" fill="#334155" rx="22" ry="10" />
                <ellipse cx="320" cy="90" fill="#334155" rx="16" ry="8" />
                <ellipse cx="400" cy="130" fill="#334155" rx="18" ry="9" />
                <path
                  d="M 0,190 Q 220,180 440,165 T 800,180 T 1000,190"
                  fill="none"
                  opacity="0.4"
                  stroke="#38bdf8"
                  strokeDasharray="4,6"
                  strokeWidth="1"
                />
              </svg>

              {/* Map Pin 1: Kemayoran SRV-2026-001 */}
              <div
                onClick={() => navigate('/surveys/SRV-2026-001/approved')}
                className="absolute left-[56%] top-[62%] transform -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer"
              >
                <div className="relative flex items-center justify-center">
                  <span className="absolute -inset-2 rounded-full bg-blue-500/30 animate-ping" />
                  <div className="w-9 h-9 rounded-full bg-blue-600 border-2 border-white shadow-lg flex items-center justify-center text-white ring-4 ring-blue-500/20">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </div>
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 bottom-11 w-64 bg-slate-900/95 backdrop-blur text-white p-2.5 rounded-xl border border-slate-700 shadow-xl">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider font-mono">
                      WMO: 96745
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 text-[9px] font-bold border border-blue-500/30">
                      ON_SURVEY
                    </span>
                  </div>
                  <p className="text-xs font-bold leading-tight text-white">
                    Stasiun Meteorologi Kemayoran
                  </p>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    SRV-2026-001 • (-6.1558, 106.8414)
                  </p>
                </div>
              </div>

              {/* Map Pin 2: Kepulauan Seribu SRV-2026-002 */}
              <div
                onClick={() => navigate('/admin/surveys/SRV-2026-002/verify')}
                className="absolute left-[34%] top-[36%] transform -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer"
              >
                <div className="relative flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-amber-500 border-2 border-white shadow-lg flex items-center justify-center text-white ring-4 ring-amber-500/20">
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
                <div className="absolute left-1/2 -translate-x-1/2 bottom-10 w-60 bg-slate-900/95 backdrop-blur text-white p-2.5 rounded-xl border border-slate-700 shadow-xl">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider font-mono">
                      SRV-2026-002
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold border border-amber-500/30">
                      WAITING_VERIFY
                    </span>
                  </div>
                  <p className="text-xs font-bold leading-tight text-white">
                    Stasiun Geofisika Kep. Seribu
                  </p>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    Menunggu verifikasi Admin • 2 Surat Terunggah
                  </p>
                </div>
              </div>

              {/* Map Pin 3: Tanjung Priok SRV-2026-003 */}
              <div
                onClick={() => navigate('/surveys/SRV-2026-003/step3')}
                className="absolute left-[76%] top-[44%] transform -translate-x-1/2 -translate-y-1/2 z-20 group cursor-pointer"
              >
                <div className="relative flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-emerald-500 border-2 border-white shadow-lg flex items-center justify-center text-white ring-4 ring-emerald-500/20">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        d="M5 13l4 4L19 7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.5"
                      />
                    </svg>
                  </div>
                </div>
                <div className="absolute left-1/2 -translate-x-1/2 bottom-10 w-60 bg-slate-900/95 backdrop-blur text-white p-2.5 rounded-xl border border-slate-700 shadow-xl">
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider font-mono">
                      WMO: 96741
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black border border-amber-500/30">
                      POSTPONED
                    </span>
                  </div>
                  <p className="text-xs font-bold leading-tight text-white">
                    Stasiun Maritim Tanjung Priok
                  </p>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    SRV-2026-003 • (-6.1075, 106.8805)
                  </p>
                </div>
              </div>

              {/* Bottom Right Mini Map Legend */}
              <div className="absolute right-3 bottom-3 bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-2.5 shadow-lg text-[10px] text-white space-y-1 z-20">
                <p className="font-bold text-slate-300 border-b border-slate-700 pb-1 mb-1 text-[9px] uppercase tracking-wider">
                  Legenda Status Stasiun
                </p>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  <span>Sedang Survei (ON_SURVEY)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span>Menunggu Verifikasi / Ditunda</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>Perlu Revisi (NEEDS_REVISION)</span>
                </div>
              </div>
            </div>
          </section>
          {/* END: Survey Stations Distribution & Calibration Map Widget */}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* BEGIN: Left Column (Survei List & Filters) */}
            <div className="lg:col-span-8 space-y-4">
              {/* Filter Tabs Bar */}
              <div className="bg-white p-2 rounded-2xl border border-[#ECEEF2] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('ALL')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition ${
                      activeTab === 'ALL'
                        ? 'bg-slate-100 font-bold text-slate-800'
                        : 'text-slate-500 font-medium hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    Semua ({surveys.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ACTION_NEEDED')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition ${
                      activeTab === 'ACTION_NEEDED'
                        ? 'bg-slate-100 font-bold text-slate-800'
                        : 'text-slate-500 font-medium hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    Menunggu Tindakan ({actionNeededCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ON_SURVEY')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition ${
                      activeTab === 'ON_SURVEY'
                        ? 'bg-slate-100 font-bold text-slate-800'
                        : 'text-slate-500 font-medium hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    Sedang Survei ({kpi.onSurvey})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('REVISION_POSTPONED')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs whitespace-nowrap transition ${
                      activeTab === 'REVISION_POSTPONED'
                        ? 'bg-slate-100 font-bold text-slate-800'
                        : 'text-slate-500 font-medium hover:bg-slate-50 hover:text-slate-800'
                    }`}
                  >
                    Revisi &amp; Ditunda ({kpi.draftAndPostponed + kpi.revisionRequired})
                  </button>
                </div>

                <div className="flex items-center gap-2 pr-2 self-end sm:self-auto text-xs text-slate-500">
                  <span>Urutkan:</span>
                  <span className="font-bold text-slate-800 flex items-center gap-1">Terbaru</span>
                </div>
              </div>

              {/* Survey Ticket Cards (Clean White Canto without border-l-4) */}
              {loading ? (
                <div className="bg-white border border-[#ECEEF2] rounded-2xl p-8 text-center text-xs text-slate-500">
                  Memuat daftar tiket survei dari database db_presurvei...
                </div>
              ) : filteredSurveys.length === 0 ? (
                <div className="bg-white border border-[#ECEEF2] rounded-2xl p-8 text-center text-xs text-slate-500">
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
                      className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm space-y-4"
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
                              className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-bold"
                            >
                              {m}
                            </span>
                          ))}
                          <span className="w-1 h-1 rounded-full bg-slate-300" />
                          <span className="text-xs text-slate-500 font-bold font-mono">
                            {survey.surveyCode}
                          </span>
                        </div>
                        <StatusBadge status={survey.status} />
                      </div>

                      <h3 className="font-bold text-base text-slate-900">{survey.title}</h3>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <svg
                            className="w-4 h-4 text-slate-400"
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
                            className="w-4 h-4 text-slate-400"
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
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                        {survey.status === 'ON_SURVEY' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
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
                                className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 transition flex items-center gap-1.5"
                              >
                                Status Berangkat
                              </Link>
                              <Link
                                to={`/surveys/${survey.surveyCode}/print-checklist`}
                                className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 transition flex items-center gap-1.5"
                              >
                                <svg
                                  className="w-3.5 h-3.5 text-slate-500"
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
                              <Link
                                to={`/surveys/${survey.surveyCode}/return-checklist`}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                              >
                                Isi Ceklis Alat Kembali
                              </Link>
                            </div>
                          </>
                        )}

                        {survey.status === 'WAITING_ADMIN_VERIFY' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-indigo-700 font-semibold">
                              <svg
                                className="w-3.5 h-3.5 text-indigo-600"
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
                                  user.role === 'ADMIN'
                                    ? `/admin/surveys/${survey.surveyCode}/verify`
                                    : `/surveys/${survey.surveyCode}/step4`
                                }
                                className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                              >
                                {user.role === 'ADMIN'
                                  ? 'Buka Verifikasi Admin'
                                  : 'Lihat Tinjauan Pengajuan'}
                              </Link>
                            </div>
                          </>
                        )}

                        {survey.status === 'POSTPONED' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-amber-700 font-semibold">
                              <svg
                                className="w-4 h-4 text-amber-500"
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
                            <Link
                              to={`/surveys/${survey.surveyCode}/step3`}
                              className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                            >
                              Perbarui Uji Alat
                            </Link>
                          </>
                        )}

                        {isRevisionStatus(survey.status) && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-rose-600 font-semibold">
                              <svg
                                className="w-4 h-4 text-rose-500"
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
                            <Link
                              to={`/surveys/${survey.surveyCode}/revision`}
                              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                            >
                              Lihat Catatan Revisi Admin
                            </Link>
                          </>
                        )}

                        {survey.status === 'DRAFT' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
                              <span>
                                Surat wajib terunggah: {mandatoryDocsCount}/2 • Lanjutkan pengisian wizard
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Link
                                to={`/surveys/${survey.surveyCode}/step1`}
                                className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-xs rounded-xl transition"
                              >
                                Langkah 1 (Lokasi)
                              </Link>
                              <Link
                                to={`/surveys/${survey.surveyCode}/step2`}
                                className="px-3.5 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-xs rounded-xl transition"
                              >
                                Langkah 2 (Surat)
                              </Link>
                              <Link
                                to={`/surveys/${survey.surveyCode}/step3`}
                                className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl transition"
                              >
                                Langkah 3 (Uji Alat)
                              </Link>
                            </div>
                          </>
                        )}

                        {(survey.status === 'RETURN_CHECKED' || survey.status === 'COMPLETED') && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                              <span>
                                {survey.status === 'COMPLETED'
                                  ? 'Siklus survei selesai & inventaris terekonsiliasi'
                                  : 'Ceklis kembali terisi • Menunggu konfirmasi Admin'}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={`http://localhost:3002?surveyCode=${encodeURIComponent(
                                  survey.surveyCode
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold text-xs rounded-xl shadow-xs transition flex items-center gap-1.5"
                              >
                                Pasca-Survei / Arsip Laporan →
                              </a>
                              <Link
                                to={`/admin/surveys/${survey.surveyCode}/confirm-return`}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                              >
                                {survey.status === 'COMPLETED'
                                  ? 'Lihat Rekap Rekonsiliasi'
                                  : 'Konfirmasi Pengembalian (Admin)'}
                              </Link>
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
                className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm space-y-3.5"
                data-purpose="widget-info-udara"
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                  </span>
                  <h4 className="font-bold text-xs text-slate-800">Informasi Kategori Udara</h4>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3.5 text-xs text-slate-600 leading-relaxed">
                  Jadwal inspeksi AWS dan kalibrasi instrumen lapangan wajib melampirkan 2 dokumen surat resmi yang terverifikasi Admin sebelum keberangkatan.
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500 font-medium">Prioritas Pengujian Sensor</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                    Normal
                  </span>
                </div>
              </div>

              {/* Widget 2: Alur Pra-Survei (Stepper) */}
              <div
                className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm space-y-4"
                data-purpose="widget-alur-pra-survei"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-slate-900 tracking-wide">
                    Alur Pra-Survei BMKG
                  </h4>
                  <span className="text-[10px] font-mono font-medium text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                    SOP BMKG-04 v2.0
                  </span>
                </div>
                <div className="space-y-4 relative pl-1">
                  <div className="flex items-start gap-3 relative">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 text-xs font-bold z-10">
                      ✓
                    </div>
                    <div className="absolute left-3 top-6 w-[2px] h-6 bg-slate-200 -ml-px" />
                    <div>
                      <p className="text-xs font-bold text-slate-800 leading-tight">
                        1. Lokasi Peta, Jadwal &amp; Tim
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Penetapan koordinat stasiun, jadwal, dan personel
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 relative">
                    <div className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 text-xs font-bold z-10">
                      ✓
                    </div>
                    <div className="absolute left-3 top-6 w-[2px] h-6 bg-slate-200 -ml-px" />
                    <div>
                      <p className="text-xs font-bold text-slate-800 leading-tight">
                        2. Upload 2 Surat
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Surat persetujuan &amp; izin BMN - otomatis terceklis
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 relative">
                    <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-300 flex items-center justify-center shrink-0 text-xs font-extrabold z-10">
                      3
                    </div>
                    <div className="absolute left-3 top-6 w-[2px] h-6 bg-slate-200 -ml-px" />
                    <div>
                      <p className="text-xs font-bold text-indigo-700 leading-tight flex items-center gap-1.5">
                        3. Katalog Bergambar &amp; Uji Alat
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />
                      </p>
                      <p className="text-[11px] text-slate-400">
                        100% alat utama &amp; pendukung wajib lolos uji
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-400 border border-slate-200 flex items-center justify-center shrink-0 text-xs font-semibold z-10">
                      4
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 leading-tight">
                        4. Verifikasi Admin &amp; Berangkat
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Persetujuan tiket, survei lapangan, dan ceklis fisik kembali
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Widget 3: Status Uji Kalibrasi Alat */}
              <div
                className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm space-y-4"
                data-purpose="widget-status-kalibrasi"
              >
                <div className="flex items-center gap-2">
                  <svg
                    className="w-4 h-4 text-indigo-600"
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
                  <h4 className="font-bold text-xs text-slate-900">Status Katalog Alat Utama</h4>
                </div>
                <div className="space-y-3 divide-y divide-slate-100">
                  {mainUnits.slice(0, 4).map((unit) => (
                    <div key={unit.id} className="flex items-center justify-between pt-2">
                      <div>
                        <p className="text-xs font-bold text-slate-800 leading-tight">
                          {unit.name}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          {unit.equipmentCode} {unit.bmnNumber ? `• BMN: ${unit.bmnNumber}` : ''}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                          unit.availability === 'TERSEDIA'
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                            : 'bg-indigo-50 text-indigo-700 border-indigo-200'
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
