import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Inbox } from 'lucide-react';
import { Link } from '../../portal/portalRouter';
import NavbarCanto from '../../components/NavbarCanto';
import StatusBadge from '../../components/StatusBadge';
import { useSidebar } from '../../context/SidebarContext';
import { usePortal } from '../../context/PortalContext';
import { parseSurveyMatras, Survey, SurveyStatus, isRevisionStatus } from '../../types/domain';

type HistoryFilter = 'ALL' | 'ACTIVE' | 'ON_SURVEY' | 'COMPLETED';

const FILTERS: Array<{ key: HistoryFilter; label: string }> = [
  { key: 'ALL', label: 'Semua' },
  { key: 'ACTIVE', label: 'Dalam Proses' },
  { key: 'ON_SURVEY', label: 'Sedang Survei' },
  { key: 'COMPLETED', label: 'Selesai' },
];

function matchesFilter(status: SurveyStatus, filter: HistoryFilter): boolean {
  if (filter === 'ALL') return true;
  if (filter === 'ON_SURVEY') return status === 'ON_SURVEY' || status === 'RETURN_CHECKED';
  if (filter === 'COMPLETED') return status === 'COMPLETED';
  return (
    status === 'DRAFT' ||
    status === 'POSTPONED' ||
    status === 'WAITING_ADMIN_VERIFY' ||
    isRevisionStatus(status)
  );
}

const formatDate = (d?: string | null) =>
  d
    ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    : '-';

export const HistoryPage: React.FC = () => {
  const { isSidebarOpen } = useSidebar();
  const { base, isAdminPortal } = usePortal();
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filter, setFilter] = useState<HistoryFilter>('ALL');

  useEffect(() => {
    setLoading(true);
    fetch('/api/dashboard', { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { surveys?: Survey[] }) => {
        if (Array.isArray(data.surveys)) setSurveys(data.surveys);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const items = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return surveys.filter(
      (s) =>
        matchesFilter(s.status, filter) &&
        (!q ||
          s.surveyCode.toLowerCase().includes(q) ||
          s.title.toLowerCase().includes(q) ||
          (s.locationName || '').toLowerCase().includes(q))
    );
  }, [surveys, filter, searchQuery]);

  const detailPath = (s: Survey): string => {
    if (s.status === 'COMPLETED' || s.status === 'RETURN_CHECKED') {
      return `${base}/surveys/${s.surveyCode}/print-checklist`;
    }
    if (s.status === 'ON_SURVEY') return `${base}/surveys/${s.surveyCode}/approved`;
    if (s.status === 'WAITING_ADMIN_VERIFY' && isAdminPortal) {
      return `${base}/verification/${s.surveyCode}`;
    }
    if (isRevisionStatus(s.status)) return `${base}/surveys/${s.surveyCode}/revision`;
    return `${base}/surveys/${s.surveyCode}/step1`;
  };

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen flex flex-col transition-[padding] duration-200 ease-out ${
        isSidebarOpen ? 'lg:pl-60' : 'lg:pl-0'
      }`}
    >
      <NavbarCanto searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <main className="flex-1 min-w-0">
        <div className="p-4 sm:p-6 space-y-5 max-w-[1440px] w-full mx-auto">
          <section className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                Histori Survei
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
                Seluruh riwayat tiket survei beserta kode tiket dan status siklus hidupnya hingga
                Selesai.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold tabular-nums">
              {items.length} Tiket
            </span>
          </section>

          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                  filter === f.key
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Memuat histori survei...
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
              <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Belum ada riwayat survei yang cocok dengan filter.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto shadow-sm">
              <table className="w-full text-left text-xs" data-purpose="history-table">
                <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold text-[11px]">
                  <tr>
                    <th className="px-4 py-3">Kode Tiket</th>
                    <th className="px-4 py-3">Kegiatan</th>
                    <th className="px-4 py-3">Lokasi</th>
                    <th className="px-4 py-3">Divisi / Matra</th>
                    <th className="px-4 py-3">Jadwal Rencana</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {items.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3 font-mono font-bold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                        {s.surveyCode}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100 max-w-[220px]">
                        {s.title}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-[240px]">
                        {s.locationName}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {s.division} · {parseSurveyMatras(s.matras).join(', ')}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatDate(s.plannedDeparture)} – {formatDate(s.plannedReturn)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={s.status} plannedDeparture={s.plannedDeparture} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          to={detailPath(s)}
                          className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-300 font-semibold hover:underline whitespace-nowrap"
                        >
                          Buka <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default HistoryPage;
