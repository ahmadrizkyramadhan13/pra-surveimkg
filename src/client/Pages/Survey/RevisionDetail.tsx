import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link, useNavigate } from '../../portal/portalRouter';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import { DocumentType, Survey } from '../../types/domain';

export const RevisionDetail: React.FC = () => {
  const { surveyCode = 'SRV-2026-004' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [uploadingDoc, setUploadingDoc] = useState<DocumentType | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [targetUploadType, setTargetUploadType] = useState<DocumentType>('BMN_EXIT_PERMIT');

  const loadSurvey = () => {
    fetch(`/api/surveys/${surveyCode}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { survey?: Survey }) => {
        if (data?.survey) {
          setSurvey(data.survey);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadSurvey();
  }, [surveyCode]);

  const approvalDoc = survey?.documents?.find((d) => d.docType === 'APPROVAL_LETTER');
  const bmnDoc = survey?.documents?.find((d) => d.docType === 'BMN_EXIT_PERMIT');

  const formatDate = (iso?: string) => {
    if (!iso) return '01 Mar 2026';
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleQuickReupload = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setUploadingDoc(targetUploadType);

    try {
      const formData = new FormData();
      formData.append('docType', targetUploadType);
      formData.append(
        'documentNumber',
        targetUploadType === 'APPROVAL_LETTER'
          ? approvalDoc?.documentNumber || 'SP.04/BMKG/II/2026'
          : bmnDoc?.documentNumber || '408/BMN/LOG/II/2026'
      );
      formData.append('file', file);

      const res = await fetch(`/api/surveys/${surveyCode}/documents`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengunggah ulang dokumen.');
      }

      if (data.survey) {
        setSurvey(data.survey);
      } else {
        loadSurvey();
      }
      setSuccessMsg(`Berkas perbaikan ${targetUploadType} berhasil diunggah ulang.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengunggah ulang berkas.');
    } finally {
      setUploadingDoc(null);
    }
  };

  const handleResubmitToAdmin = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/surveys/${surveyCode}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengajukan ulang ke Admin.');
      }
      if (data.survey) {
        setSurvey(data.survey);
      }
      setSuccessMsg(
        'Tiket berhasil diajukan ulang ke Admin (status: WAITING_ADMIN_VERIFY).'
      );
      setTimeout(() => {
        navigate('/');
      }, 900);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengajukan ulang ke Admin.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased text-[13px] transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="hidden"
        onChange={(e) => handleQuickReupload(e.target.files?.[0])}
      />

      <main
        className="flex-1 overflow-y-auto px-6 lg:px-8 py-6"
        data-purpose="survey-detail-container"
      >
        <div className="max-w-[1200px] mx-auto space-y-6">
          {/* BEGIN: 1. Header & Navigation Section */}
          <section data-purpose="survey-header-metadata">
            <nav className="flex items-center space-x-2 text-[11px] font-medium text-slate-400 dark:text-slate-500 mb-2.5">
              <Link
                to="/"
                className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              >
                Beranda Survei
              </Link>
              <span>›</span>
              <span>Detail Pengajuan</span>
              <span>›</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold font-mono">
                {surveyCode}
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-rose-600 dark:text-rose-400 font-semibold">
                (Status: {survey?.status || 'PERLU REVISI'})
              </span>
            </nav>

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-1">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                    {surveyCode}
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
                    METEOROLOGI &amp; KLIMATOLOGI
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    Layar 7 — Status &amp; Perbaikan Revisi
                  </span>
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                  {survey?.title || 'Pengecekan Akuisisi Data Klimatologi Bogor'}
                </h2>
              </div>

              <div className="inline-flex items-center px-4 py-2 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200 shadow-sm shrink-0">
                <span className="relative flex h-3 w-3 mr-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500" />
                </span>
                <div>
                  <div className="text-[9px] uppercase tracking-wider font-extrabold text-rose-500 dark:text-rose-400 leading-none">
                    STATUS TIKET
                  </div>
                  <div className="text-xs font-black text-rose-700 dark:text-rose-300 tracking-tight mt-0.5">
                    PERLU REVISI (NEEDS_REVISION)
                  </div>
                </div>
              </div>
            </div>
          </section>
          {/* END: Header & Navigation Section */}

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

          {/* BEGIN: 2. Admin Revision Callout Banner */}
          <section
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm"
            data-purpose="admin-revision-callout"
          >
            <div className="flex items-start space-x-4">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0 text-lg shadow-sm">
                ⚠️
              </div>
              <div className="flex-1 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                    Catatan Penolakan / Revisi dari Verifikator Admin
                  </h3>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30">
                    Tindakan Diperlukan
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {survey?.verifiedByAdmin?.name || 'Ahmad Rizky Ramadhan (ADMIN)'}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    Verifikator Administrasi &amp; Logistik BMKG
                  </span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  “
                  {survey?.revisionNotes ||
                    'File scan Surat Izin Keluar Barang BMN / Surat Jalan buram dan halaman lampiran daftar serial number terpotong. Mohon unggah ulang berkas scan PDF yang jelas.'}
                  ”
                </div>
              </div>
            </div>
          </section>
          {/* END: Admin Revision Callout Banner */}

          {/* BEGIN: Ringkasan Pengajuan */}
          <section
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm"
            data-purpose="survey-summary-card"
          >
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                Ringkasan Pengajuan Survei Lapangan
              </h3>
              <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-lg border border-slate-200 dark:border-slate-700">
                {surveyCode}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Nama Kegiatan
                </span>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1 leading-snug">
                  {survey?.title || 'Pengecekan Akuisisi Data Klimatologi Bogor'}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Lokasi Penugasan
                </span>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {survey?.locationName || 'Stasiun Klimatologi Jawa Barat (Bogor)'}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                  ({survey?.latitude ?? -6.5519}, {survey?.longitude ?? 106.7561})
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Jadwal Rencana Pelaksanaan
                </span>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {formatDate(survey?.plannedDeparture)} s/d{' '}
                  {formatDate(survey?.plannedReturn)}
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-3.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Ketua Tim Ditugaskan
                </span>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {survey?.leaderName || 'Budi Santoso, S.Tr.'}
                </p>
                <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                  NIP: {survey?.leaderNip || '199104102015031004'}
                </p>
              </div>
            </div>
          </section>
          {/* END: Ringkasan Pengajuan */}

          {/* BEGIN: 2-Column Section for Documents and Instruments */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT: Rincian Status per Dokumen Surat */}
            <div className="lg:col-span-7 space-y-4">
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm"
                data-purpose="document-status-details"
              >
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Rincian Status Dokumen Surat Wajib
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                    Periksa &amp; Unggah Ulang
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Dokumen 1: APPROVAL_LETTER */}
                  <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/50">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-snug">
                            1. Surat Persetujuan Unit (APPROVAL_LETTER)
                          </h4>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                              approvalDoc?.isVerified
                                ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                                : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                            }`}
                          >
                            {approvalDoc?.isVerified
                              ? 'Diterima (isVerified = true)'
                              : 'Perlu Verifikasi (isVerified = false)'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
                          Nomor Berkas: {approvalDoc?.documentNumber || 'SP.04/BMKG/II/2026'}
                        </p>
                      </div>
                      {approvalDoc?.fileUrl && (
                        <a
                          href={approvalDoc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-800"
                        >
                          Lihat Berkas
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Dokumen 2: BMN_EXIT_PERMIT */}
                  <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50/20 dark:bg-rose-500/10">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-xs font-bold text-rose-950 dark:text-rose-200 leading-snug">
                            2. Surat Izin Keluar Barang BMN / Surat Jalan (BMN_EXIT_PERMIT)
                          </h4>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30">
                            {bmnDoc?.isVerified
                              ? 'Diterima (isVerified = true)'
                              : 'Ditolak / Perlu Unggah Ulang (isVerified = false)'}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                          Nomor Berkas: {bmnDoc?.documentNumber || '408/BMN/LOG/II/2026'}
                        </p>
                        {bmnDoc?.adminNotes && (
                          <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-900 dark:text-rose-200 mt-2">
                            <div className="font-semibold text-rose-700 dark:text-rose-400">
                              Catatan Spesifik Dokumen:
                            </div>
                            <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-0.5">
                              “{bmnDoc.adminNotes}”
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-rose-100 dark:border-rose-500/25 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Format: PDF/JPG/PNG, maks. 10MB
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={uploadingDoc === 'BMN_EXIT_PERMIT'}
                          onClick={() => {
                            setTargetUploadType('BMN_EXIT_PERMIT');
                            fileInputRef.current?.click();
                          }}
                          className="inline-flex items-center justify-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors"
                        >
                          <span>
                            {uploadingDoc === 'BMN_EXIT_PERMIT'
                              ? 'Mengunggah...'
                              : '📄 Unggah Ulang Berkas Scan PDF'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: Rincian Pemulihan & Pemeriksaan Peralatan */}
            <div className="lg:col-span-5 space-y-4">
              <div
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm"
                data-purpose="equipment-readiness-details"
              >
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Pemeriksaan &amp; Kesiapan Peralatan
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                    SIAP 100%
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/25 space-y-2">
                  <h4 className="text-xs font-bold text-emerald-950 dark:text-emerald-200">
                    Status Alat: Pemeriksaan Kesiapan Laboratorium
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Pastikan seluruh instrumen utama &amp; pendukung telah diverifikasi pada
                    Langkah 3 dan dinyatakan <strong>LOLOS / SIAP</strong> sebelum mengajukan ulang.
                  </p>
                </div>

                <div className="space-y-2 pt-3">
                  {(survey?.mainItems || []).map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {item.mainUnit.equipmentCode} — {item.mainUnit.name}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded">
                        {item.preTestStatus}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800">
                  <Link
                    to={`/surveys/${surveyCode}/step3`}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors shadow-sm"
                  >
                    <span>🔧 Tinjau / Ganti Unit Alat (Buka Langkah 3)</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* BEGIN: 6. Action Buttons at Bottom */}
          <section
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm"
            data-purpose="survey-action-footer"
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Pastikan berkas perbaikan telah diunggah sebelum mengajukan verifikasi kembali ke
                  Admin.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/"
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  Kembali ke Dashboard Survei
                </Link>
                <Link
                  to={`/surveys/${surveyCode}/step2`}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-500/30 transition-colors"
                >
                  Unggah Ulang Surat (Langkah 2)
                </Link>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleResubmitToAdmin}
                  className="inline-flex items-center space-x-2 px-5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors"
                >
                  <span>
                    {submitting
                      ? 'Mengajukan Ulang...'
                      : '🔄 Ajukan Ulang Verifikasi ke Admin (WAITING_ADMIN_VERIFY)'}
                  </span>
                </button>
              </div>
            </div>
          </section>
          {/* END: Action Buttons at Bottom */}
        </div>
      </main>
    </div>
  );
};

export default RevisionDetail;
