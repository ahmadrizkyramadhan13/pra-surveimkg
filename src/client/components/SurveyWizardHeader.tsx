import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Survey, SurveyStatus } from '../types/domain';
import StatusBadge from './StatusBadge';

interface SurveyWizardHeaderProps {
  currentStep: 1 | 2 | 3 | 4;
  survey?: Survey | null;
  surveyCode?: string;
  isEditMode?: boolean;
  statusOverride?: SurveyStatus;
}

interface WizardTransitionState {
  pathname: string;
  step: 1 | 2 | 3 | 4;
  surveyCode: string;
  unmountedAt: number | null;
}

// Tracks the previously active wizard step across route unmounts so CSS morphing plays smoothly.
let lastWizardState: WizardTransitionState | null = null;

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
      'Unggah 2 surat wajib (Persetujuan Unit & Izin Keluar BMN) dan 2 surat opsional (Permintaan/PKS jika eksternal).',
  },
  {
    step: 3,
    label: 'Katalog & Uji Alat',
    description:
      'Pilih alat utama sesuai divisi & matra, catat tanggal & keterangan uji fungsi, serta atur Set alat pendukung.',
  },
  {
    step: 4,
    label: 'Tinjau & Ajukan',
    description:
      'Periksa kembali ringkasan wilayah, divisi & matra, kelengkapan 2 surat wajib, dan hasil uji kesiapan alat sebelum dikirim.',
  },
];

export const SurveyWizardHeader: React.FC<SurveyWizardHeaderProps> = ({
  currentStep,
  survey,
  surveyCode,
  isEditMode = false,
  statusOverride,
}) => {
  const location = useLocation();
  const activeCode = survey?.surveyCode || surveyCode || '';
  const effectiveStatus: SurveyStatus = statusOverride || survey?.status || 'DRAFT';
  const activeStepMeta = WIZARD_STEPS.find((s) => s.step === currentStep) || WIZARD_STEPS[0];

  // Steps are clickable when the survey already exists in DB (or when already past Step 1)
  const canNavigateToSavedStep = Boolean(
    activeCode && (survey?.id || isEditMode || currentStep > 1)
  );

  const [visualStep, setVisualStep] = useState<1 | 2 | 3 | 4>(() => {
    if (
      lastWizardState &&
      lastWizardState.pathname !== location.pathname &&
      lastWizardState.step !== currentStep
    ) {
      const isRecent =
        lastWizardState.unmountedAt === null ||
        Date.now() - lastWizardState.unmountedAt < 1500;
      const isSameSurveyFlow =
        lastWizardState.pathname.includes('/create/') ||
        !lastWizardState.surveyCode ||
        !activeCode ||
        lastWizardState.surveyCode === activeCode;

      if (isRecent && isSameSurveyFlow) {
        return lastWizardState.step;
      }
    }
    return currentStep;
  });

  useEffect(() => {
    if (visualStep !== currentStep) {
      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setVisualStep(currentStep);
        });
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    lastWizardState = {
      pathname: location.pathname,
      step: currentStep,
      surveyCode: activeCode,
      unmountedAt: null,
    };

    return () => {
      if (lastWizardState && lastWizardState.pathname === location.pathname) {
        lastWizardState.unmountedAt = Date.now();
      }
    };
  }, [currentStep, visualStep, location.pathname, activeCode]);

  return (
    <header className="space-y-4" data-purpose="survey-wizard-header">
      {/* 1. Header Atas Seragam: Breadcrumb, Judul Utama & Badge Status Tiket */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center flex-wrap gap-1.5 text-xs text-slate-500 font-medium"
          >
            <Link className="hover:text-[#4F46E5] transition-colors" to="/">
              Penugasan Lapangan
            </Link>
            <span className="text-slate-300">&gt;</span>
            <Link className="hover:text-[#4F46E5] transition-colors" to="/">
              Survei Saya
            </Link>
            <span className="text-slate-300">&gt;</span>
            <span className="text-[#4F46E5] font-semibold">
              Langkah {currentStep}: {activeStepMeta.label}
            </span>
          </nav>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {survey?.title || 'Ajukan Survei Baru'}
          </h1>

          <p className="text-xs text-slate-500 leading-relaxed max-w-3xl">
            {activeStepMeta.description}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0 md:pt-1">
          <div className="inline-flex items-center flex-wrap gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#ECEEF2] shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              STATUS TIKET:
            </span>
            <StatusBadge status={effectiveStatus} compact />
            {activeCode && (
              <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-[#ECEEF2]">
                {activeCode}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Hybrid Morphing Stepper (Gabungan Layar 4 & Layar 5 Stitch) */}
      <section
        className="bg-white rounded-2xl border border-[#ECEEF2] p-5 mb-6 shadow-xs"
        data-purpose="survey-progress-stepper"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-2 md:gap-0">
          {WIZARD_STEPS.map((item) => {
            const isCompleted = item.step < visualStep;
            const isActive = item.step === visualStep;
            const targetPath = activeCode ? `/surveys/${activeCode}/step${item.step}` : '#';
            const isClickable = item.step !== currentStep && canNavigateToSavedStep;

            const isLeftFilled = item.step > 1 && item.step <= visualStep;
            const isRightFilled = item.step < 4 && item.step < visualStep;

            return (
              <React.Fragment key={item.step}>
                <div
                  className={`group relative flex items-center gap-3.5 md:flex-col md:items-center md:gap-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                    isActive
                      ? 'md:flex-[1.5_1_0%] md:min-w-[230px]'
                      : 'md:flex-[1_1_0%] md:min-w-[115px]'
                  }`}
                  aria-current={item.step === currentStep ? 'step' : undefined}
                >
                  {isClickable && (
                    <Link
                      to={targetPath}
                      aria-label={`Kembali ke Langkah ${item.step}: ${item.label}`}
                      className="absolute inset-0 z-20 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]"
                    />
                  )}

                  {/* Top Morphing Axis: Left Connector + Node/Card + Right Connector */}
                  <div
                    className={`flex items-center md:h-[66px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isActive ? 'w-full' : 'w-auto md:w-full'
                    }`}
                  >
                    {/* Left Arm */}
                    <div
                      aria-hidden="true"
                      className={`hidden md:flex items-center min-w-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        isActive ? 'flex-[0.0001_1_0%] opacity-0' : 'flex-[1_1_0%] opacity-100'
                      }`}
                    >
                      {item.step > 1 && (
                        <div className="w-full h-[2.5px] bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full bg-[#4F46E5] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                              isLeftFilled ? 'w-full' : 'w-0'
                            }`}
                          />
                        </div>
                      )}
                    </div>

                    {/* Morphing Step Node (Circle <-> Active Indigo Block Card) */}
                    <div
                      className={`relative z-10 flex items-center shrink-0 overflow-hidden border-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] transform motion-reduce:transition-none ${
                        isActive
                          ? 'w-full h-[66px] rounded-2xl bg-[#4F46E5] border-transparent text-white px-5 py-3.5 shadow-md shadow-indigo-500/20 justify-start scale-100'
                          : isCompleted
                          ? `w-11 h-11 rounded-full bg-[#10B981] border-transparent text-white shadow-sm ring-4 ring-white justify-center scale-100 ${
                              isClickable ? 'group-hover:scale-105 group-hover:bg-emerald-600' : ''
                            }`
                          : `w-11 h-11 rounded-full bg-slate-50 border-slate-200 text-slate-400 font-bold ring-4 ring-white justify-center scale-100 ${
                              isClickable
                                ? 'group-hover:border-[#4F46E5]/50 group-hover:text-[#4F46E5] group-hover:bg-indigo-50/50'
                                : ''
                            }`
                      }`}
                    >
                      {isActive ? (
                        <div className="flex items-center gap-3.5 w-full min-w-0 animate-wizard-card-in">
                          <div className="w-9 h-9 rounded-full bg-white/20 text-white font-bold flex items-center justify-center text-sm shrink-0">
                            {item.step}
                          </div>
                          <div className="min-w-0 text-left flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold tracking-wider uppercase text-indigo-100 whitespace-nowrap">
                                LANGKAH {item.step}
                              </span>
                              <span className="bg-white/20 text-white text-[10px] px-2 py-0.5 rounded-md font-bold tracking-wider leading-none">
                                AKTIF
                              </span>
                            </div>
                            <p className="text-[13px] font-bold text-white truncate mt-0.5 leading-tight">
                              {item.label}
                            </p>
                          </div>
                        </div>
                      ) : isCompleted ? (
                        <svg
                          className="w-5 h-5 stroke-[2.75] animate-wizard-check-pop shrink-0"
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
                        <span className="text-sm font-bold tracking-tight">
                          {String(item.step).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    {/* Right Arm */}
                    <div
                      aria-hidden="true"
                      className={`hidden md:flex items-center min-w-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        isActive ? 'flex-[0.0001_1_0%] opacity-0' : 'flex-[1_1_0%] opacity-100'
                      }`}
                    >
                      {item.step < 4 && (
                        <div className="w-full h-[2.5px] bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full bg-[#4F46E5] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                              isRightFilled ? 'w-full' : 'w-0'
                            }`}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Caption Below Circle (Completed & Upcoming States) */}
                  {!isActive && (
                    <div className="min-w-0 flex-1 md:flex-initial md:w-full md:-mt-0.5 md:px-1.5 md:text-center animate-wizard-caption-in">
                      {isCompleted ? (
                        <>
                          <p
                            className={`text-xs font-bold text-[#10B981] leading-snug ${
                              isClickable ? 'group-hover:text-emerald-700' : ''
                            }`}
                          >
                            Langkah {item.step}: {item.label} (Selesai ✓)
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Selesai Diverifikasi
                          </p>
                        </>
                      ) : (
                        <>
                          <p
                            className={`text-xs font-semibold text-slate-500 leading-snug ${
                              isClickable ? 'group-hover:text-[#4F46E5]' : ''
                            }`}
                          >
                            Langkah {item.step}: {item.label}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Tahap Berikutnya
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Mobile Vertical Connector */}
                {item.step < 4 && (
                  <div
                    aria-hidden="true"
                    className="md:hidden w-[2.5px] h-3 ml-[21px] my-0.5 rounded-full bg-slate-200 overflow-hidden"
                  >
                    <div
                      className={`w-full bg-[#4F46E5] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        item.step < visualStep ? 'h-full' : 'h-0'
                      }`}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>
    </header>
  );
};

export default SurveyWizardHeader;
