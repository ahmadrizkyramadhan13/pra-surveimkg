import React from 'react';
import { Link } from '../portal/portalRouter';
import { Survey, SurveyStatus } from '../types/domain';
import StatusBadge from './StatusBadge';

interface SurveyWizardHeaderProps {
  currentStep: 1 | 2 | 3 | 4;
  survey?: Survey | null;
  surveyCode?: string;
  isEditMode?: boolean;
  statusOverride?: SurveyStatus;
}

const WIZARD_STEPS: Array<{
  step: 1 | 2 | 3 | 4;
  label: string;
  description: string;
}> = [
  {
    step: 1,
    label: 'Divisi, Lokasi & Tim',
    description:
      'Pilih divisi & matra, lengkapi wilayah administratif, titik koordinat di peta, jadwal rencana, dan personel tim survei.',
  },
  {
    step: 2,
    label: 'Dokumen Surat',
    description:
      'Unggah 2 surat wajib (Persetujuan Unit & Izin Keluar BMN) serta 2 surat opsional apabila kegiatan melibatkan pihak eksternal.',
  },
  {
    step: 3,
    label: 'Katalog & Uji Alat',
    description:
      'Pilih alat utama sesuai divisi & matra, catat tanggal & keterangan uji fungsi, serta atur jumlah Set alat pendukung.',
  },
  {
    step: 4,
    label: 'Tinjau & Ajukan',
    description:
      'Periksa kembali ringkasan wilayah, divisi & matra, kelengkapan surat, dan hasil uji kesiapan alat sebelum diajukan.',
  },
];

export const SurveyWizardHeader: React.FC<SurveyWizardHeaderProps> = ({
  currentStep,
  survey,
  surveyCode,
  isEditMode = false,
  statusOverride,
}) => {
  const activeCode = survey?.surveyCode || surveyCode || '';
  const effectiveStatus: SurveyStatus = statusOverride || survey?.status || 'DRAFT';
  const activeStepMeta = WIZARD_STEPS.find((s) => s.step === currentStep) || WIZARD_STEPS[0];

  const canNavigateToSavedStep = Boolean(
    activeCode && (survey?.id || isEditMode || currentStep > 1)
  );

  return (
    <header className="space-y-4" data-purpose="survey-wizard-header">
      {/* Header Atas Seragam */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium"
          >
            <Link
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              to="/"
            >
              Penugasan Lapangan
            </Link>
            <span className="text-slate-300 dark:text-slate-600">&gt;</span>
            <Link
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              to="/"
            >
              Survei Saya
            </Link>
            <span className="text-slate-300 dark:text-slate-600">&gt;</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
              Langkah {currentStep}: {activeStepMeta.label}
            </span>
          </nav>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {survey?.title || 'Ajukan Survei Baru'}
          </h1>

          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-3xl">
            {activeStepMeta.description}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0 md:pt-1">
          <div className="inline-flex items-center flex-wrap gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap">
              STATUS TIKET:
            </span>
            <StatusBadge status={effectiveStatus} plannedDeparture={survey?.plannedDeparture} compact />
            {activeCode && (
              <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                {activeCode}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stepper Lingkaran Seragam (4 Tahap) */}
      <section
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 mb-6 shadow-xs"
        data-purpose="survey-progress-stepper"
      >
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 md:gap-0">
          {WIZARD_STEPS.map((item) => {
            const isCompleted = item.step < currentStep;
            const isActive = item.step === currentStep;
            const targetPath = activeCode ? `/surveys/${activeCode}/step${item.step}` : '#';
            const isClickable = item.step !== currentStep && canNavigateToSavedStep;

            const leftConnectorGreen = item.step > 1 && item.step <= currentStep;
            const rightConnectorGreen = item.step < 4 && item.step < currentStep;

            return (
              <div
                key={item.step}
                className="group relative flex items-center gap-3 md:flex-col md:items-center md:gap-2"
                aria-current={isActive ? 'step' : undefined}
              >
                {isClickable && (
                  <Link
                    to={targetPath}
                    aria-label={`Pindah ke Langkah ${item.step}: ${item.label}`}
                    className="absolute inset-0 z-20 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  />
                )}

                {/* Horizontal Axis: Left Line + Circular Node + Right Line */}
                <div className="flex items-center md:w-full">
                  {/* Left Connector */}
                  <div className="hidden md:flex flex-1 items-center">
                    {item.step > 1 && (
                      <div
                        className={`w-full h-[2.5px] transition-colors ${
                          leftConnectorGreen
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    )}
                  </div>

                  {/* Uniform Circular Node */}
                  <div
                    className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                      isCompleted
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : isActive
                        ? 'bg-indigo-600 text-white ring-4 ring-indigo-100 dark:ring-indigo-500/25 shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {isCompleted ? (
                      <svg
                        className="w-5 h-5 stroke-[2.75]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <polyline
                          points="20 6 9 17 4 12"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <span>{item.step}</span>
                    )}
                  </div>

                  {/* Right Connector */}
                  <div className="hidden md:flex flex-1 items-center">
                    {item.step < 4 && (
                      <div
                        className={`w-full h-[2.5px] transition-colors ${
                          rightConnectorGreen
                            ? 'bg-emerald-600 dark:bg-emerald-500'
                            : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    )}
                  </div>
                </div>

                {/* Label Below Node */}
                <div className="min-w-0 md:text-center md:px-2">
                  <p
                    className={`text-xs leading-snug whitespace-nowrap ${
                      isActive
                        ? 'font-bold text-indigo-700 dark:text-indigo-300'
                        : isCompleted
                        ? 'font-bold text-emerald-700 dark:text-emerald-400'
                        : 'font-semibold text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Langkah {item.step}: {item.label}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {isCompleted ? 'Selesai' : isActive ? 'Sedang Aktif' : 'Tahap Berikutnya'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </header>
  );
};

export default SurveyWizardHeader;
