import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import SurveyWizardHeader from '../../components/SurveyWizardHeader';
import { DocumentType, Survey, SurveyDocument } from '../../types/domain';

export const Step2UploadLetters: React.FC = () => {
  const { surveyCode = 'SRV-2026-001' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [approvalDocNumber, setApprovalDocNumber] = useState<string>('SP.04/BMKG/II/2026');
  const [bmnDocNumber, setBmnDocNumber] = useState<string>('408/BMN/LOG/II/2026');
  const [uploadingType, setUploadingType] = useState<DocumentType | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const approvalInputRef = useRef<HTMLInputElement | null>(null);
  const bmnInputRef = useRef<HTMLInputElement | null>(null);

  const loadSurvey = () => {
    fetch(`/api/surveys/${surveyCode}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { survey?: Survey }) => {
        if (data?.survey) {
          setSurvey(data.survey);
          const doc1 = data.survey.documents?.find((d) => d.docType === 'APPROVAL_LETTER');
          const doc2 = data.survey.documents?.find((d) => d.docType === 'BMN_EXIT_PERMIT');
          if (doc1?.documentNumber) setApprovalDocNumber(doc1.documentNumber);
          if (doc2?.documentNumber) setBmnDocNumber(doc2.documentNumber);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadSurvey();
  }, [surveyCode]);

  const approvalDoc: SurveyDocument | undefined = survey?.documents?.find(
    (d) => d.docType === 'APPROVAL_LETTER'
  );
  const bmnDoc: SurveyDocument | undefined = survey?.documents?.find(
    (d) => d.docType === 'BMN_EXIT_PERMIT'
  );

  const uploadedCount =
    (approvalDoc?.isUploaded ? 1 : 0) + (bmnDoc?.isUploaded ? 1 : 0);
  const progressPercent = uploadedCount * 50;

  const handleFileUpload = async (docType: DocumentType, file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setUploadingType(docType);

    try {
      const formData = new FormData();
      formData.append('docType', docType);
      formData.append(
        'documentNumber',
        docType === 'APPROVAL_LETTER' ? approvalDocNumber : bmnDocNumber
      );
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
      setSuccessMsg(
        `Dokumen ${
          docType === 'APPROVAL_LETTER'
            ? 'Surat Persetujuan Unit'
            : 'Surat Izin Keluar Barang BMN'
        } berhasil diunggah dan otomatis terceklis (isUploaded: true).`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah dokumen.');
    } finally {
      setUploadingType(null);
    }
  };

  const handleSaveMeta = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (approvalDoc) {
        await fetch(`/api/surveys/${surveyCode}/documents/APPROVAL_LETTER`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ documentNumber: approvalDocNumber }),
        });
      }
      if (bmnDoc) {
        await fetch(`/api/surveys/${surveyCode}/documents/BMN_EXIT_PERMIT`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ documentNumber: bmnDocNumber }),
        });
      }
      setSuccessMsg('Nomor dokumen & progres Langkah 2 berhasil disimpan.');
      loadSurvey();
    } catch {
      setErrorMsg('Gagal menyimpan nomor dokumen.');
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
      className={`bg-[#F8FAFC] text-slate-800 font-sans antialiased min-h-screen flex flex-col transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 p-6 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <SurveyWizardHeader currentStep={2} survey={survey} surveyCode={surveyCode} />

        {/* BEGIN: Mandatory Helper Banner at Top */}
          <section
            className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-4 flex gap-3.5 items-start shadow-sm"
            data-purpose="mandatory-legal-banner"
          >
            <div className="text-indigo-600 mt-0.5 shrink-0 bg-indigo-100 p-2 rounded-xl">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" strokeWidth="2" />
                <line strokeWidth="2" x1="12" x2="12" y1="16" y2="12" />
                <line strokeWidth="2" x1="12" x2="12.01" y1="8" y2="8" />
              </svg>
            </div>
            <div>
              <h4 className="text-xs font-bold text-indigo-950 leading-snug">
                Ketentuan Legalitas &amp; Unggah Dokumen Pra-Survei:
              </h4>
              <p className="text-xs text-indigo-900/80 leading-relaxed mt-1">
                Sistem tidak menerbitkan surat secara otomatis dan tidak menggunakan tanda tangan elektronik BSrE di sistem ini. Penguji (USER) wajib mengunggah file PDF/JPG/PNG (maks. 10 MB) dari Surat Persetujuan Unit dan Surat Izin Keluar Barang BMN yang telah ditandatangani basah/stempel resmi untuk mencentang kelengkapan berkas secara otomatis.
              </p>
            </div>
          </section>
          {/* END: Mandatory Helper Banner at Top */}

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
              {successMsg}
            </div>
          )}

          {/* BEGIN: Progress & Synchronized Rule Callout */}
          <section
            className="bg-white rounded-2xl border border-[#ECEEF2] shadow-sm p-6"
            data-purpose="progress-banner"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-700 tracking-wider uppercase">
                  Progres Kelengkapan Dokumen
                </span>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
                    uploadedCount === 2
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                      : 'text-amber-700 bg-amber-50 border-amber-200'
                  }`}
                >
                  {uploadedCount} dari 2 Surat Terunggah ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <div className="bg-slate-50 border border-[#ECEEF2] rounded-xl p-3 flex items-start gap-2.5 mt-2">
                <svg
                  className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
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
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>
                    {uploadedCount === 2
                      ? 'Kedua surat telah terunggah (isUploaded = true).'
                      : 'Silakan unggah 2 dokumen wajib di bawah ini.'}
                  </strong>{' '}
                  Status tiket tetap DRAFT hingga seluruh alat di Langkah 3 selesai diuji (100% LOLOS/SIAP) sebelum tombol Ajukan Verifikasi dapat ditekan.
                </p>
              </div>
            </div>
          </section>
          {/* END: Progress & Synchronized Rule Callout */}

          {/* BEGIN: DocumentListCards (Strictly 2 Slots) */}
          <section className="space-y-4" data-purpose="document-upload-cards">
            {/* Hidden File Inputs */}
            <input
              ref={approvalInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => handleFileUpload('APPROVAL_LETTER', e.target.files?.[0])}
            />
            <input
              ref={bmnInputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              className="hidden"
              onChange={(e) => handleFileUpload('BMN_EXIT_PERMIT', e.target.files?.[0])}
            />

            {/* SLOT 1: Surat Persetujuan dari Unit (docType: APPROVAL_LETTER) */}
            <article className="bg-white rounded-2xl border border-[#ECEEF2] shadow-sm p-6 hover:shadow-md transition-shadow">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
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
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900 leading-none">
                        1. Surat Persetujuan Unit / Surat Tugas Unit Kerja
                      </h3>
                      {approvalDoc?.isUploaded ? (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <svg
                            className="w-3.5 h-3.5 text-emerald-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <polyline
                              points="20 6 9 17 4 12"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2.5"
                            />
                          </svg>
                          ✓ Terunggah (Otomatis Terceklis - isUploaded: true)
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-slate-200">
                          Belum Diunggah (isUploaded: false)
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                          approvalDoc?.isVerified
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {approvalDoc?.isVerified
                          ? 'Terverifikasi Admin (isVerified: true)'
                          : 'Menunggu Verifikasi Admin'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-mono">docType: APPROVAL_LETTER</p>
                    <p className="text-xs text-slate-500">
                      Surat disposisi / persetujuan resmi penugasan dari Kepala Balai / Unit Kerja BMKG pelaksana.
                    </p>
                  </div>
                </div>

                <div className="lg:w-72 shrink-0">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor Dokumen (documentNumber - Opsional)
                  </label>
                  <input
                    type="text"
                    value={approvalDocNumber}
                    onChange={(e) => setApprovalDocNumber(e.target.value)}
                    placeholder="Contoh: SP.04/BMKG/II/2026"
                    className="w-full text-xs font-mono font-semibold bg-slate-50 border border-[#ECEEF2] rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Uploaded File Details & Actions */}
              <div className="mt-5 bg-slate-50/70 border border-[#ECEEF2] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 border border-red-200">
                    PDF
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800 font-mono">
                      {approvalDoc?.fileUrl
                        ? approvalDoc.fileUrl.split('/').pop()
                        : 'Belum ada file dipilih (Maks. 10 MB PDF/JPG/PNG)'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {approvalDoc
                        ? `${formatFileSize(approvalDoc.fileSizeByte)} • Diunggah Otomatis Terceklis`
                        : 'Klik tombol Unggah Berkas di sebelah kanan untuk mengunggah file'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {approvalDoc?.fileUrl && (
                    <a
                      href={approvalDoc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#ECEEF2] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm transition-colors"
                    >
                      Lihat Berkas
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={uploadingType === 'APPROVAL_LETTER'}
                    onClick={() => approvalInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 shadow-sm transition-colors"
                  >
                    {uploadingType === 'APPROVAL_LETTER'
                      ? 'Mengunggah...'
                      : approvalDoc?.isUploaded
                      ? 'Ganti File'
                      : 'Unggah Berkas'}
                  </button>
                </div>
              </div>
            </article>

            {/* SLOT 2: Surat Izin Keluar Barang BMN / Surat Jalan (docType: BMN_EXIT_PERMIT) */}
            <article className="bg-white rounded-2xl border border-[#ECEEF2] shadow-sm p-6 hover:shadow-md transition-shadow">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                    <svg
                      className="w-6 h-6 stroke-[1.8]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900 leading-none">
                        2. Surat Izin Keluar Barang BMN / Surat Jalan
                      </h3>
                      {bmnDoc?.isUploaded ? (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-emerald-200">
                          <svg
                            className="w-3.5 h-3.5 text-emerald-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <polyline
                              points="20 6 9 17 4 12"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2.5"
                            />
                          </svg>
                          ✓ Terunggah (Otomatis Terceklis - isUploaded: true)
                        </span>
                      ) : (
                        <span className="bg-slate-100 text-slate-600 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-slate-200">
                          Belum Diunggah (isUploaded: false)
                        </span>
                      )}
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                          bmnDoc?.isVerified
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {bmnDoc?.isVerified
                          ? 'Terverifikasi Admin (isVerified: true)'
                          : 'Menunggu Verifikasi Admin'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-mono">docType: BMN_EXIT_PERMIT</p>
                    <p className="text-xs text-slate-500">
                      Surat pengeluaran instrumen sensor/peralatan survei resmi bertandatangan Penanggung Jawab BMN / Gudang.
                    </p>
                  </div>
                </div>

                <div className="lg:w-72 shrink-0">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor Dokumen (documentNumber - Opsional)
                  </label>
                  <input
                    type="text"
                    value={bmnDocNumber}
                    onChange={(e) => setBmnDocNumber(e.target.value)}
                    placeholder="Contoh: 408/BMN/LOG/II/2026"
                    className="w-full text-xs font-mono font-semibold bg-slate-50 border border-[#ECEEF2] rounded-xl px-3 py-2 text-slate-800 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Uploaded File Details & Actions */}
              <div className="mt-5 bg-slate-50/70 border border-[#ECEEF2] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 border border-red-200">
                    PDF
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800 font-mono">
                      {bmnDoc?.fileUrl
                        ? bmnDoc.fileUrl.split('/').pop()
                        : 'Belum ada file dipilih (Maks. 10 MB PDF/JPG/PNG)'}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {bmnDoc
                        ? `${formatFileSize(bmnDoc.fileSizeByte)} • Diunggah Otomatis Terceklis`
                        : 'Klik tombol Unggah Berkas di sebelah kanan untuk mengunggah file'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {bmnDoc?.fileUrl && (
                    <a
                      href={bmnDoc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#ECEEF2] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 shadow-sm transition-colors"
                    >
                      Lihat Berkas
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={uploadingType === 'BMN_EXIT_PERMIT'}
                    onClick={() => bmnInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-xs font-semibold text-indigo-700 shadow-sm transition-colors"
                  >
                    {uploadingType === 'BMN_EXIT_PERMIT'
                      ? 'Mengunggah...'
                      : bmnDoc?.isUploaded
                      ? 'Ganti File'
                      : 'Unggah Berkas'}
                  </button>
                </div>
              </div>
            </article>
          </section>
          {/* END: DocumentListCards */}

          {/* BEGIN: NavigationFooterActions */}
          <footer
            className="bg-white rounded-2xl border border-[#ECEEF2] shadow-sm p-4 flex flex-col sm:flex-row items-center justify-between gap-4 mt-8"
            data-purpose="form-actions-footer"
          >
            <Link
              to={`/surveys/${surveyCode}/step1`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#ECEEF2] bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold shadow-sm transition-colors"
            >
              ← Kembali ke Langkah 1 (Lokasi &amp; Tim)
            </Link>

            <div className="w-full sm:w-auto flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleSaveMeta}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#ECEEF2] bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold shadow-sm transition-colors"
              >
                Simpan Draf
              </button>
              <button
                type="button"
                onClick={async () => {
                  await handleSaveMeta();
                  navigate(`/surveys/${surveyCode}/step3`);
                }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-500/25 transition-all"
              >
                <span>Lanjut ke Langkah 3 (Katalog &amp; Uji Alat) →</span>
              </button>
            </div>
          </footer>
          {/* END: NavigationFooterActions */}
      </main>
    </div>
  );
};

export default Step2UploadLetters;
