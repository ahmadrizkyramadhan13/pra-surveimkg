import React from 'react';
import { SurveyStatus, SURVEY_STATUS_LABELS, isApprovedAwaitingDeparture } from '../types/domain';

interface StatusBadgeProps {
  status: SurveyStatus;
  compact?: boolean;
  plannedDeparture?: string | null;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, compact = false, plannedDeparture }) => {
  const awaiting = isApprovedAwaitingDeparture(status, plannedDeparture);
  const label = awaiting ? 'Disetujui' : SURVEY_STATUS_LABELS[status] || status;

  const styleMap: Record<
    SurveyStatus,
    { wrapper: string; dot: string; text: string }
  > = {
    DRAFT: {
      wrapper:
        'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      dot: 'bg-slate-500 dark:bg-slate-400',
      text: compact ? 'DRAFT' : label,
    },
    POSTPONED: {
      wrapper:
        'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30',
      dot: 'bg-amber-500 dark:bg-amber-400',
      text: compact ? 'POSTPONED' : label,
    },
    WAITING_ADMIN_VERIFY: {
      wrapper:
        'bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-500/30',
      dot: 'bg-indigo-600 dark:bg-indigo-400',
      text: compact ? 'WAITING_ADMIN_VERIFY' : label,
    },
    REVISION_REQUIRED: {
      wrapper:
        'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
      dot: 'bg-rose-500 dark:bg-rose-400',
      text: compact ? 'NEEDS_REVISION' : label,
    },
    NEEDS_REVISION: {
      wrapper:
        'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-500/30',
      dot: 'bg-rose-500 dark:bg-rose-400',
      text: compact ? 'NEEDS_REVISION' : label,
    },
    ON_SURVEY: {
      wrapper:
        'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-500/30',
      dot: 'bg-emerald-500 dark:bg-emerald-400',
      text: compact ? 'SEDANG SURVEI' : label,
    },
    RETURN_CHECKED: {
      wrapper:
        'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-500/30',
      dot: 'bg-blue-600 dark:bg-blue-400',
      text: compact ? 'RETURN_CHECKED' : label,
    },
    COMPLETED: {
      wrapper:
        'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/35',
      dot: 'bg-emerald-600 dark:bg-emerald-400',
      text: compact ? 'SELESAI' : label,
    },
  };

  const current = awaiting
    ? {
        wrapper:
          'bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30',
        dot: 'bg-sky-500 dark:bg-sky-400',
        text: 'DISETUJUI',
      }
    : styleMap[status] || styleMap.DRAFT;

  return (
    <span
      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider inline-flex items-center gap-1.5 border ${current.wrapper}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`} />
      <span>{current.text}</span>
    </span>
  );
};

export default StatusBadge;
