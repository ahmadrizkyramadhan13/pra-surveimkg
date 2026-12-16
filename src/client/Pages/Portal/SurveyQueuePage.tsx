import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Inbox } from 'lucide-react';
import { Link } from '../../portal/portalRouter';
import NavbarCanto from '../../components/NavbarCanto';
import StatusBadge from '../../components/StatusBadge';
import { useSidebar } from '../../context/SidebarContext';
import { usePortal } from '../../context/PortalContext';
import { Survey, SurveyStatus } from '../../types/domain';

export type SurveyQueueMode = 'verification' | 'return-checklist' | 'print-checklist';

interface ModeConfig {
  title: string;
  description: string;
  statuses: SurveyStatus[];
  actionLabel: string;
  emptyText: string;
  buildPath: (base: string, code: string, status: SurveyStatus) => string;
}

const MODE_CONFIG: Record<SurveyQueueMode, ModeConfig> = {
  verification: {
    title: 'Verifikasi Pengajuan Survei',
    description:
      'Daftar pengajuan keberangkatan yang menunggu pemeriksaan surat & kesiapan alat oleh Admin.',
    statuses: ['WAITING_ADMIN_VERIFY'],
    actionLabel: 'Buka Verifikasi',
    emptyText: 'Tidak ada pengajuan yang menunggu verifikasi saat ini.',
    buildPath: (base, code) => `${base}/verification/${code}`,
  },
  'return-checklist': {
    title: 'Ceklis Pengembalian Alat',
    description:
      'Pilih tiket survei yang sedang di lapangan untuk mengisi ceklis pengembalian peralatan.',
    statuses: ['ON_SURVEY', 'RETURN_CHECKED'],
    actionLabel: 'Isi Ceklis Kembali',
    emptyText: 'Belum ada tiket survei yang sedang berada di lapangan.',
    buildPath: (base, code) => `${base}/surveys/${code}/return-checklist`,
  },
  'print-checklist': {
    title: 'Cetak Lembar Ceklis A4',
    description: 'Pilih tiket survei untuk mencetak atau meninjau lembar ceklis peralatan A4.',
    statuses: ['WAITING_ADMIN_VERIFY', 'ON_SURVEY', 'RETURN_CHECKED', 'COMPLETED'],
    actionLabel: 'Buka Ceklis A4',
    emptyText: 'Belum ada tiket survei yang siap dicetak.',
    buildPath: (base, code) => `${base}/surveys/${code}/print-checklist`,
  },
};

interface SurveyQueuePageProps {
  mode: SurveyQueueMode;
}

export const SurveyQueuePage: React.FC<SurveyQueuePageProps> = ({ mode }) => {
  const { isSidebarOpen } = useSidebar();
  const { base } = usePortal();
  const config = MODE_CONFIG[mode];
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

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
        config.statuses.includes(s.status) &&
        (!q ||
          s.surveyCode.toLowerCase().includes(q) ||
          s.title.toLowerCase().includes(q) ||
          (s.locationName || '').toLowerCase().includes(q))
    );
  }, [surveys, config, searchQuery]);

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen flex flex-col transition-[padding] duration-200 ease-out ${
        isSidebarOpen ? 'lg:pl-60' : 'lg:pl-0'
      }`}
    >
      <NavbarCanto searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <main className="flex-1 min-w-0">
        <div className="p-4 sm:p-6 space-y-5 max-w-6xl w-full mx-auto">
          <section className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {config.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
                {config.description}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200/80 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold tabular-nums">
              {items.length} Tiket
            </span>
          </section>

          {loading ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Memuat daftar tiket survei...
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
              <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">{config.emptyText}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map((s) => (
                <article
                  key={s.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {s.surveyCode}
                    </span>
                    <StatusBadge status={s.status} plannedDeparture={s.plannedDeparture} />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {s.title}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {[s.district, s.city, s.province].filter(Boolean).join(', ') || s.locationName}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatDate(s.plannedDeparture)} – {formatDate(s.plannedReturn)}
                  </p>
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                    <Link
                      to={config.buildPath(base, s.surveyCode, s.status)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 dark:hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                    >
                      {config.actionLabel}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SurveyQueuePage;
