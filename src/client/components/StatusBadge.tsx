import React from 'react';
import { SurveyStatus, SURVEY_STATUS_LABELS } from '../types/domain';

interface StatusBadgeProps {
  status: SurveyStatus;
  compact?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, compact = false }) => {
  const label = SURVEY_STATUS_LABELS[status] || status;

  const styleMap: Record<
    SurveyStatus,
    { wrapper: string; dot: string; text: string }
  > = {
    DRAFT: {
      wrapper: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-500',
      text: compact ? 'DRAFT' : label,
    },
    POSTPONED: {
      wrapper: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
      text: compact ? 'POSTPONED' : label,
    },
    WAITING_ADMIN_VERIFY: {
      wrapper: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
      dot: 'bg-indigo-600',
      text: compact ? 'WAITING_ADMIN_VERIFY' : label,
    },
    REVISION_REQUIRED: {
      wrapper: 'bg-rose-50 text-rose-600 border-rose-200',
      dot: 'bg-rose-500',
      text: compact ? 'NEEDS_REVISION' : label,
    },
    NEEDS_REVISION: {
      wrapper: 'bg-rose-50 text-rose-600 border-rose-200',
      dot: 'bg-rose-500',
      text: compact ? 'NEEDS_REVISION' : label,
    },
    ON_SURVEY: {
      wrapper: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
      dot: 'bg-emerald-500',
      text: compact ? 'ON_SURVEY' : 'Sedang Survei (ON_SURVEY)',
    },
    RETURN_CHECKED: {
      wrapper: 'bg-blue-50 text-blue-700 border-blue-200',
      dot: 'bg-blue-600',
      text: compact ? 'RETURN_CHECKED' : label,
    },
    COMPLETED: {
      wrapper: 'bg-emerald-100 text-emerald-800 border-emerald-300',
      dot: 'bg-emerald-600',
      text: compact ? 'COMPLETED' : label,
    },
  };

  const current = styleMap[status] || styleMap.DRAFT;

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
