import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link, useNavigate } from '../../portal/portalRouter';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import SurveyWizardHeader from '../../components/SurveyWizardHeader';
import { DocumentType, Survey, SurveyDocument } from '../../types/domain';

interface DocumentSlotConfig {
  docType: DocumentType;
  number: number;
  title: string;
  subtitle: string;
  required: boolean;
  placeholder: string;
}

const DOCUMENT_SLOTS: DocumentSlotConfig[] = [
  {
    docType: 'APPROVAL_LETTER',
    number: 1,
    title: '1. Surat Persetujuan Unit Kerja',
    subtitle:
      'Surat disposisi / persetujuan resmi penugasan dari Kepala Pusat / Kepala Unit Kerja BMKG pelaksana.',
    required: true,
    placeholder: 'Contoh: SP.04/BMKG/II/2026',
  },
  {
    docType: 'BMN_EXIT_PERMIT',
    number: 2,
    title: '2. Surat Izin Keluar BMN',
    subtitle:
      'Surat izin pengeluaran instrumen sensor/peralatan survei resmi bertandatangan Penanggung Jawab BMN / Gudang.',
    required: true,
    placeholder: 'Contoh: 408/BMN/LOG/II/2026',
  },
  {
    docType: 'REQUEST_LETTER',
    number: 3,
    title: '3. Surat Permintaan Eksternal',
    subtitle:
      'Khusus apabila survei merupakan permintaan resmi atau peminjaman alat dari instansi / mitra eksternal.',
    required: false,
    placeholder: 'Contoh: REQ/EXT/III/2026 (Opsional)',
  },
  {
    docType: 'PKS_DOCUMENT',
    number: 4,
    title: '4. Perjanjian Kerja Sama (PKS)',
    subtitle:
      'Dokumen Perjanjian Kerja Sama (PKS) apabila kegiatan lapangan dilaksanakan bersama mitra kampus/lembaga luar.',
    required: false,
    placeholder: 'Contoh: PKS/BMKG-MITRA/2026 (Opsional)',
  },
];

export const Step2UploadLetters: React.FC = () => {
  const { surveyCode = 'SRV-2026-001' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [docNumbers, setDocNumbers] = useState<Record<DocumentType, string>>({
    APPROVAL_LETTER: '',
    BMN_EXIT_PERMIT: '',
    REQUEST_LETTER: '',
    PKS_DOCUMENT: '',
  });
  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRefs = useRef<Partial<Record<DocumentType, HTMLInputElement | null>>>({});

  const loadSurvey = () => {
    fetch(`/api/surveys/${surveyCode}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { survey?: Survey }) => {
        if (data?.survey) {
          setSurvey(data.survey);
          const nextNums: Record<DocumentType, string> = {
            APPROVAL_LETTER: '',
            BMN_EXIT_PERMIT: '',
            REQUEST_LETTER: '',
            PKS_DOCUMENT: '',
          };
          for (const d of data.survey.documents || []) {
            if (d.documentNumber) {
              nextNums[d.docType] = d.documentNumber;
            }
          }
          setDocNumbers(nextNums);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadSurvey();
  }, [surveyCode]);

  const getDoc = (docType: DocumentType): SurveyDocument | undefined =>
    survey?.documents?.find((d) => d.docType === docType);

  const mandatoryDocsCount =
    (getDoc('APPROVAL_LETTER')?.isUploaded ? 1 : 0) +
    (getDoc('BMN_EXIT_PERMIT')?.isUploaded ? 1 : 0);
  const optionalDocsCount =
    (getDoc('REQUEST_LETTER')?.isUploaded ? 1 : 0) +
    (getDoc('PKS_DOCUMENT')?.isUploaded ? 1 : 0);
  const progressPercent = mandatoryDocsCount * 50;
  const canProceed = mandatoryDocsCount === 2;

  const handleFileUpload = async (docType: DocumentType, file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setUploadingType(docType);

    try {
      const formData = new FormData();
      formData.append('docType', docType);
      formData.append('documentNumber', docNumbers[docType] || '');
      formData.append('file', file);

      const res = await fetch(`/api/surveys/${surveyCode}/documents`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah dokumen.');
      }

      if (data.survey) {
        setSurvey(data.survey);
      } else {
        loadSurvey();
      }
      const slotMeta = DOCUMENT_SLOTS.find((s) => s.docType === docType);
      setSuccessMsg(
        `Dokumen "${slotMeta?.title || docType}" berhasil diunggah dan otomatis terceklis (isUploaded: true).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah dokumen.');
    } finally {
      setUploadingType(null);
    }
  };

  const handleSaveMeta = async (): Promise<boolean> => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      for (const slot of DOCUMENT_SLOTS) {
        const num = docNumbers[slot.docType];
        const existingDoc = getDoc(slot.docType);
        if (existingDoc || num.trim()) {
          await fetch(`/api/surveys/${surveyCode}/documents/${slot.docType}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify({ documentNumber: num }),
          });
        }
      }
      setSuccessMsg('Nomor dokumen & progres Langkah 2 berhasil disimpan.');
      loadSurvey();
      return true;
    } catch {
      setErrorMsg('Gagal menyimpan nomor dokumen.');
      return false;
    }
  };

  const formatFileSize = (bytes?: number | null) => {
    if (!bytes) return '1.2 MB';
    const mb = bytes / (1024 * 1024);
    if (mb >= 0.1) return `${mb.toFixed(1)} MB`;
    const kb = Math.max(1, Math.round(bytes / 1024));
    return `${kb} KB`;
  };

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased min-h-screen flex flex-col transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 p-6 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <SurveyWizardHeader currentStep={2} survey={survey} surveyCode={surveyCode} />

        {/* Helper Banner */}
        <section
          className="bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/25 rounded-2xl p-4 flex gap-3.5 items-start shadow-sm"
          data-purpose="mandatory-legal-banner"
        >
          <div className="text-indigo-600 dark:text-indigo-300 mt-0.5 shrink-0 bg-indigo-100 dark:bg-indigo-500/20 p-2 rounded-xl">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" strokeWidth="2" />
              <line strokeWidth="2" x1="12" x2="12" y1="16" y2="12" />
              <line strokeWidth="2" x1="12" x2="12.01" y1="8" y2="8" />
            </svg>
          </div>
          <div>
            <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200 leading-snug">
              Ketentuan Unggah Dokumen (2 Wajib + 2 Opsional) &amp; Kebebasan Pindah Langkah:
            </h4>
            <p className="text-xs text-indigo-900/80 dark:text-slate-300 leading-relaxed mt-1">
              Unggah file PDF/JPG/PNG (maks. 10 MB). Slot 1 &amp; 2 bersifat <strong>WAJIB</strong>{' '}
              (wajib untuk melanjutkan ke Langkah 3 dan mengajukan ke Admin), sedangkan Slot 3 &amp; 4 bersifat{' '}
              <strong>OPSIONAL</strong> (khusus kegiatan eksternal / kerja sama).{' '}
              <strong className="text-indigo-700 dark:text-indigo-300">
                Langkah 3 baru dapat dibuka setelah kedua dokumen Wajib terunggah; Anda tetap bebas menyimpan draf kapan saja
              </strong>{' '}
              .
            </p>
          </div>
        </section>

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {successMsg}
          </div>
        )}

        {/* Progress Banner */}
        <section
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6"
          data-purpose="progress-banner"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 tracking-wider uppercase">
                Progres Kelengkapan Dokumen
              </span>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                    mandatoryDocsCount === 2
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30'
                      : 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30'
                  }`}
                >
                  Wajib: {mandatoryDocsCount} / 2 Surat Terunggah ({progressPercent}%)
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full border bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700">
                  Opsional: {optionalDocsCount} / 2 Terunggah
                </span>
              </div>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </section>

        {/* 4 Document Upload Slots */}
        <section className="space-y-4" data-purpose="document-upload-cards">
          {DOCUMENT_SLOTS.map((slot) => {
            const doc = getDoc(slot.docType);
            const isUploaded = Boolean(doc?.isUploaded && doc?.fileUrl);

            return (
              <article
                key={slot.docType}
                className={`bg-white dark:bg-slate-900 rounded-2xl border shadow-sm p-6 hover:shadow-md transition-shadow ${
                  slot.required
                    ? 'border-slate-200 dark:border-slate-800'
                    : 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/30 dark:bg-slate-900/70'
                }`}
              >
                <input
                  ref={(el) => {
                    fileInputRefs.current[slot.docType] = el;
                  }}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handleFileUpload(slot.docType, e.target.files?.[0])}
                />

                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex gap-4">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                        slot.required
                          ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-100 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400'
                          : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <svg
                        className="w-6 h-6 stroke-[1.8]"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-none">
                          {slot.title}
                        </h3>
                        {slot.required ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                            Wajib
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                            Opsional
                          </span>
                        )}

                        {isUploaded ? (
                          <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30 whitespace-nowrap">
                            ✓ Terunggah
                          </span>
                        ) : (
                          <span className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 whitespace-nowrap">
                            Belum Diunggah
                          </span>
                        )}

                        {isUploaded && (
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${
                              doc?.isVerified
                                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                            }`}
                          >
                            {doc?.isVerified
                              ? 'Terverifikasi Admin'
                              : 'Menunggu Verifikasi Admin'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{slot.subtitle}</p>
                    </div>
                  </div>

                  <div className="lg:w-72 shrink-0">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Nomor Dokumen (Opsional)
                    </label>
                    <input
                      type="text"
                      value={docNumbers[slot.docType]}
                      onChange={(e) =>
                        setDocNumbers((prev) => ({
                          ...prev,
                          [slot.docType]: e.target.value,
                        }))
                      }
                      placeholder={slot.placeholder}
                      className="w-full text-xs font-mono font-semibold bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Uploaded File Details & Actions */}
                <div className="mt-5 bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-rose-500/20 text-red-600 dark:text-rose-300 flex items-center justify-center font-bold text-xs shrink-0 border border-red-200 dark:border-rose-500/30">
                      PDF
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 font-mono">
                        {isUploaded && doc?.fileUrl
                          ? doc.fileUrl.split('/').pop()
                          : 'Belum ada file dipilih (Maks. 10 MB PDF/JPG/PNG)'}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {isUploaded && doc
                          ? `${formatFileSize(doc.fileSizeByte)} • Diunggah Otomatis Terceklis`
                          : 'Klik tombol Unggah Berkas di sebelah kanan untuk mengunggah file'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {isUploaded && doc?.fileUrl && (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
                      >
                        Lihat Berkas
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={uploadingType === slot.docType}
                      onClick={() => fileInputRefs.current[slot.docType]?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-xs font-semibold text-indigo-700 dark:text-indigo-300 shadow-sm transition-colors"
                    >
                      {uploadingType === slot.docType
                        ? 'Mengunggah...'
                        : isUploaded
                        ? 'Ganti File'
                        : 'Unggah Berkas'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Navigation Footer Actions */}
        <footer
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 flex flex-col sm:flex-row items-center justify-between gap-4 mt-8"
          data-purpose="form-actions-footer"
        >
          <Link
            to={`/surveys/${surveyCode}/step1`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold shadow-sm transition-colors"
          >
            ← Kembali ke Langkah 1 (Lokasi &amp; Tim)
          </Link>

          <div className="w-full sm:w-auto flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleSaveMeta}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold shadow-sm transition-colors"
            >
              Simpan Draf
            </button>
            <button
              type="button"
              disabled={!canProceed}
              title={canProceed ? undefined : 'Unggah 2 dokumen Wajib terlebih dahulu'}
              onClick={async () => {
                if (!canProceed) return;
                const ok = await handleSaveMeta();
                if (ok) navigate(`/surveys/${surveyCode}/step3`);
              }}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                canProceed
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/25'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-300 dark:border-slate-700 cursor-not-allowed'
              }`}
            >
              <span>Lanjut ke Langkah 3 (Katalog &amp; Uji Alat) →</span>
            </button>
          </div>
        </footer>
        {!canProceed && (
          <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 text-right">
            Unggah Surat Persetujuan Unit Kerja dan Surat Izin Keluar BMN (Wajib) untuk melanjutkan.
          </p>
        )}
      </main>
    </div>
  );
};

export default Step2UploadLetters;
