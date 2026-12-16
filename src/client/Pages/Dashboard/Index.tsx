import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Info,
  Map as MapIcon,
  MapPin,
  Plus,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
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
    draftAndPostponed: 0,
    waitingAdminVerify: 0,
    onSurvey: 0,
    returnedAndCompleted: 0,
    revisionRequired: 0,
    total: 0,
  });
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [mainUnits, setMainUnits] = useState<MainEquipmentUnit[]>([]);
  const [, setStations] = useState<Station[]>([]);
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
        label: 'Geofisika',
        cls: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30',
      };
    }
    if (div === 'KLIMATOLOGI') {
      return {
        label: 'Klimatologi',
        cls: 'bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-200/80 dark:border-purple-500/30',
      };
    }
    return {
      label: 'Meteorologi',
      cls: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/30',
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

  const kpiCards = [
    {
      label: 'Draf & Ditunda',
      value: kpi.draftAndPostponed,
      unit: 'berkas',
      caption: 'Menunggu kelengkapan atau uji ulang',
      icon: FileText,
      iconCls: 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300',
    },
    {
      label: 'Menunggu Verifikasi Admin',
      value: kpi.waitingAdminVerify,
      unit: 'survei',
      caption: 'Siap diperiksa surat & aset BMN',
      icon: Clock,
      iconCls: 'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
    },
    {
      label: 'Sedang Survei di Lapangan',
      value: kpi.onSurvey,
      unit: 'ekspedisi',
      caption: 'Tim bertugas & alat dipinjam',
      icon: Compass,
      iconCls: 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    },
    {
      label: 'Ceklis Kembali & Selesai',
      value: kpi.returnedAndCompleted,
      unit: 'survei',
      caption: 'Alat kembali & terekonsiliasi',
      icon: CheckCircle2,
      iconCls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
    },
  ];

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased min-h-screen flex flex-col transition-[padding] duration-200 ease-out ${
        isSidebarOpen ? 'lg:pl-60' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto searchQuery={searchQuery} onSearchChange={setSearchQuery} />

      <main className="flex-1 flex flex-col min-w-0">
        <div className="p-4 sm:p-5 xl:p-6 space-y-5 max-w-[1440px] w-full mx-auto">
          {/* Formal Dashboard Header */}
          <section
            className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            data-purpose="greeting-header"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                  {isAdminPortal ? 'Kendali Verifikasi & Katalog Survei' : 'Operasional Pra-Survei Lapangan'}
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full font-mono tabular-nums">
                  <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                    {user.role}
                  </span>
                  <span className="text-slate-300 dark:text-slate-700">·</span>
                  <span>NIP {user.nip}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-3xl leading-relaxed">
                {user.name} — Direktorat Seismologi Teknik, Geofisika Potensial, dan Tanda Waktu BMKG.
              </p>
            </div>

            {!isAdminPortal && (
              <Link
                to="/portal/user/surveys/create/step1"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white font-semibold text-xs shadow-sm active:scale-[0.99] transition-colors shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Ajukan Survei Baru</span>
              </Link>
            )}
          </section>

          {/* 4 Compact KPI Stat Cards (No decorative progress bars, no repeated labels) */}
          <section
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5"
            data-purpose="summary-stats"
          >
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs min-w-0"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
                      {card.label}
                    </span>
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.iconCls}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight">
                      {card.value}
                    </span>
                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                      {card.unit}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {card.caption}
                  </p>
                </div>
              );
            })}
          </section>

          {/* Survey Stations Distribution Map Widget */}
          <section
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs overflow-hidden"
            data-purpose="survey-distribution-map"
          >
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-100 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <MapIcon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Peta Sebaran Lokasi Survei BMKG
                    </h2>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/70 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold tabular-nums whitespace-nowrap">
                      {surveys.length} Titik
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Klik pin lokasi pada peta untuk melihat detail status atau membuka tiket survei
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Peta Interaktif
              </span>
            </div>

            <DashboardSurveyMap surveys={surveys} heightClass="h-72" />
          </section>

          {/* Main Grid: Survey List + Right Reference Widgets */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column (Survei List & Filters) */}
            <div className="lg:col-span-8 space-y-3.5 min-w-0">
              {/* Filter Tabs Bar */}
              <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('ALL')}
                    className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors border tabular-nums ${
                      activeTab === 'ALL'
                        ? 'bg-indigo-600 text-white font-semibold border-indigo-600'
                        : 'bg-transparent text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    Semua ({surveys.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ACTION_NEEDED')}
                    className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors border tabular-nums ${
                      activeTab === 'ACTION_NEEDED'
                        ? 'bg-indigo-600 text-white font-semibold border-indigo-600'
                        : 'bg-transparent text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    Menunggu Tindakan ({actionNeededCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('ON_SURVEY')}
                    className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors border tabular-nums ${
                      activeTab === 'ON_SURVEY'
                        ? 'bg-indigo-600 text-white font-semibold border-indigo-600'
                        : 'bg-transparent text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    Sedang Survei ({kpi.onSurvey})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('REVISION_POSTPONED')}
                    className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors border tabular-nums ${
                      activeTab === 'REVISION_POSTPONED'
                        ? 'bg-indigo-600 text-white font-semibold border-indigo-600'
                        : 'bg-transparent text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    Revisi &amp; Ditunda ({kpi.draftAndPostponed + kpi.revisionRequired})
                  </button>
                </div>

                <div className="flex items-center gap-1.5 px-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Urutan:</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Terbaru</span>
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
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${domain.cls}`}
                          >
                            {domain.label}
                          </span>
                          {matrasList.map((m) => (
                            <span
                              key={m}
                              className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-medium"
                            >
                              {m}
                            </span>
                          ))}
                          <span className="text-slate-300 dark:text-slate-700">·</span>
                          <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold font-mono tabular-nums">
                            {survey.surveyCode}
                          </span>
                        </div>
                        <StatusBadge status={survey.status} plannedDeparture={survey.plannedDeparture} />
                      </div>

                      <h3 className="font-semibold text-sm sm:text-base text-slate-900 dark:text-slate-100 leading-snug">
                        {survey.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                          <span className="truncate">
                            {[survey.district, survey.city, survey.province]
                              .filter(Boolean)
                              .join(', ') || survey.locationName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 whitespace-nowrap tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                          <span>{formatDateRange(survey.plannedDeparture, survey.plannedReturn)}</span>
                        </div>
                      </div>

                      {/* Contextual Footer & Action Buttons */}
                      <div className="pt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 dark:border-slate-800">
                        {survey.status === 'ON_SURVEY' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>Tim sedang berada di lapangan</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/surveys/${survey.surveyCode}/approved`}
                                className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-full border border-slate-200 dark:border-slate-700 transition-colors"
                              >
                                Status Berangkat
                              </Link>
                              <Link
                                to={`/surveys/${survey.surveyCode}/print-checklist`}
                                className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-medium text-xs rounded-full border border-slate-200 dark:border-slate-700 transition-colors inline-flex items-center gap-1.5"
                              >
                                <Printer className="w-3.5 h-3.5 text-slate-400" />
                                <span>Cetak A4</span>
                              </Link>
                              {!isAdminPortal && (
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/return-checklist`}
                                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-full transition-colors"
                                >
                                  Isi Ceklis Kembali
                                </Link>
                              )}
                            </div>
                          </>
                        )}

                        {survey.status === 'WAITING_ADMIN_VERIFY' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-indigo-700 dark:text-indigo-300 font-medium tabular-nums">
                              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                              <span>{mandatoryDocsCount}/2 Surat Wajib Terunggah · 100% Alat Lolos Uji</span>
                            </div>
                            <Link
                              to={
                                isAdminPortal
                                  ? `/portal/admin/verification/${survey.surveyCode}`
                                  : `/portal/user/surveys/${survey.surveyCode}/step4`
                              }
                              className={`px-3.5 py-1.5 font-semibold text-xs rounded-full transition-colors ${
                                isAdminPortal
                                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                  : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {isAdminPortal ? 'Buka Verifikasi Admin' : 'Lihat Tinjauan Pengajuan'}
                            </Link>
                          </>
                        )}

                        {survey.status === 'POSTPONED' && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300 font-medium">
                              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
                              <span>Alat terkendala saat uji fungsi, keberangkatan ditunda</span>
                            </div>
                            {!isAdminPortal ? (
                              <Link
                                to={`/portal/user/surveys/${survey.surveyCode}/step3`}
                                className="px-3.5 py-1.5 bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 font-semibold text-xs rounded-full transition-colors"
                              >
                                Perbarui Uji Alat
                              </Link>
                            ) : (
                              <span className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-medium">
                                Menunggu Perbaikan Tim Survei
                              </span>
                            )}
                          </>
                        )}

                        {isRevisionStatus(survey.status) && (
                          <>
                            <div className="flex items-center gap-1.5 text-xs text-rose-700 dark:text-rose-300 font-medium min-w-0">
                              <AlertCircle className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" />
                              <span className="truncate">
                                Admin: {survey.revisionNotes || 'Surat Izin BMN perlu diunggah ulang'}
                              </span>
                            </div>
                            {!isAdminPortal ? (
                              <Link
                                to={`/portal/user/surveys/${survey.surveyCode}/revision`}
                                className="px-3.5 py-1.5 bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 font-semibold text-xs rounded-full transition-colors shrink-0"
                              >
                                Lihat Catatan Revisi
                              </Link>
                            ) : (
                              <span className="px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-[11px] font-medium shrink-0">
                                Menunggu Revisi Petugas
                              </span>
                            )}
                          </>
                        )}

                        {survey.status === 'DRAFT' && (
                          <>
                            <div className="text-xs text-slate-600 dark:text-slate-400 font-medium tabular-nums">
                              {isAdminPortal
                                ? `Surat wajib: ${mandatoryDocsCount}/2 · Draf sedang dilengkapi petugas`
                                : `Surat wajib: ${mandatoryDocsCount}/2 · Lanjutkan pengisian wizard`}
                            </div>
                            {!isAdminPortal && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/step1`}
                                  className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium text-xs rounded-full transition-colors"
                                >
                                  Langkah 1
                                </Link>
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/step2`}
                                  className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium text-xs rounded-full transition-colors"
                                >
                                  Langkah 2
                                </Link>
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/step3`}
                                  className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-full transition-colors"
                                >
                                  Langkah 3 (Uji Alat)
                                </Link>
                              </div>
                            )}
                          </>
                        )}

                        {(survey.status === 'RETURN_CHECKED' || survey.status === 'COMPLETED') && (
                          <>
                            <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                              {survey.status === 'COMPLETED'
                                ? 'Siklus survei selesai & inventaris terekonsiliasi'
                                : 'Ceklis kembali terisi · Menunggu konfirmasi Admin'}
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <a
                                href={`?surveyCode=${encodeURIComponent(survey.surveyCode)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 font-semibold text-xs rounded-full transition-colors"
                              >
                                Pasca-Survei →
                              </a>
                              {isAdminPortal ? (
                                <Link
                                  to={`/portal/admin/surveys/${survey.surveyCode}/confirm-return`}
                                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-full transition-colors"
                                >
                                  {survey.status === 'COMPLETED'
                                    ? 'Rekap Rekonsiliasi'
                                    : 'Konfirmasi Pengembalian'}
                                </Link>
                              ) : (
                                <Link
                                  to={`/portal/user/surveys/${survey.surveyCode}/print-checklist`}
                                  className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-medium text-xs rounded-full transition-colors"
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

            {/* Right Column (Reference Widgets) */}
            <div className="lg:col-span-4 space-y-4">
              {/* Widget 1: Informasi Ketentuan */}
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3"
                data-purpose="widget-info-udara"
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                    <Info className="w-3.5 h-3.5" />
                  </span>
                  <h3 className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                    Ketentuan Keberangkatan
                  </h3>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/80 rounded-xl p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Jadwal inspeksi AWS dan kalibrasi instrumen lapangan wajib melampirkan 2 dokumen surat resmi yang terverifikasi Admin sebelum keberangkatan.
                </div>
                <div className="flex items-center justify-between text-xs pt-0.5">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    Prioritas Pengujian Sensor
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold text-[11px]">
                    Normal
                  </span>
                </div>
              </div>

              {/* Widget 2: Alur Pra-Survei */}
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3.5"
                data-purpose="widget-alur-pra-survei"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                    Alur Pra-Survei BMKG
                  </h3>
                  <span className="text-[10px] font-mono font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                    SOP BMKG-04
                  </span>
                </div>
                <ol className="space-y-3">
                  {[
                    {
                      num: '1',
                      title: 'Lokasi Peta, Jadwal & Tim',
                      desc: 'Koordinat stasiun, jadwal, dan personel',
                    },
                    {
                      num: '2',
                      title: 'Unggah 2 Surat Wajib',
                      desc: 'Persetujuan unit & izin BMN otomatis terceklis',
                    },
                    {
                      num: '3',
                      title: 'Katalog & Uji Kesiapan Alat',
                      desc: 'Seluruh alat utama & pendukung wajib lolos uji',
                    },
                    {
                      num: '4',
                      title: 'Verifikasi Admin & Ceklis Kembali',
                      desc: 'Persetujuan berangkat hingga rekonsiliasi kantor',
                    },
                  ].map((step) => (
                    <li key={step.num} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-500/30 flex items-center justify-center shrink-0 text-[11px] font-semibold tabular-nums mt-0.5">
                        {step.num}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                          {step.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                          {step.desc}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Widget 3: Status Katalog Alat Utama */}
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3"
                data-purpose="widget-status-kalibrasi"
              >
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  <h3 className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                    Status Katalog Alat Utama
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {mainUnits.slice(0, 4).map((unit) => (
                    <div
                      key={unit.id}
                      className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 leading-tight truncate">
                          {unit.name}
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono truncate mt-0.5">
                          {unit.equipmentCode}
                          {unit.bmnNumber ? ` · BMN ${unit.bmnNumber}` : ''}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                          unit.availability === 'TERSEDIA'
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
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
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardIndex;
