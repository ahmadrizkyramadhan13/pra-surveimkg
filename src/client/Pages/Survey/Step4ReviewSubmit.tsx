import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link, useNavigate } from '../../portal/portalRouter';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import SurveyWizardHeader from '../../components/SurveyWizardHeader';
import { DocumentType, parseSurveyMatras, Survey } from '../../types/domain';

const DOC_LABELS: Array<{ docType: DocumentType; label: string; required: boolean }> = [
  { docType: 'APPROVAL_LETTER', label: '1. Surat Persetujuan Unit Kerja', required: true },
  { docType: 'BMN_EXIT_PERMIT', label: '2. Surat Izin Keluar BMN', required: true },
  {
    docType: 'REQUEST_LETTER',
    label: '3. Surat Permintaan Eksternal',
    required: false,
  },
  { docType: 'PKS_DOCUMENT', label: '4. Perjanjian Kerja Sama (PKS)', required: false },
];

export const Step4ReviewSubmit: React.FC = () => {
  const { surveyCode = 'SRV-2026-001' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/surveys/${surveyCode}`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { survey?: Survey }) => {
        if (data?.survey) {
          setSurvey(data.survey);
        }
      })
      .catch(() => {});
  }, [surveyCode]);

  const mainItems = survey?.mainItems || [];
  const supportItems = survey?.supportItems || [];
  const documents = survey?.documents || [];

  const approvalDoc = documents.find((d) => d.docType === 'APPROVAL_LETTER');
  const bmnDoc = documents.find((d) => d.docType === 'BMN_EXIT_PERMIT');
  const mandatoryUploadedCount =
    (approvalDoc?.isUploaded ? 1 : 0) + (bmnDoc?.isUploaded ? 1 : 0);

  const allMainLolos = mainItems.every((m) => m.preTestStatus === 'LOLOS');
  const allSupportSiap = supportItems.every((s) => s.preCheckStatus === 'SIAP');
  const hasAnyEquipment = mainItems.length > 0 || supportItems.length > 0;
  const allEquipmentReady = hasAnyEquipment && allMainLolos && allSupportSiap;
  const isReadyToSubmit = allEquipmentReady && mandatoryUploadedCount === 2;

  const surveyMatras = parseSurveyMatras(survey?.matras);

  const formatDate = (iso?: string | null) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleFinalSubmit = async () => {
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
        throw new Error(data.error || 'Gagal mengajukan tiket ke Admin.');
      }

      if (data.survey) {
        setSurvey(data.survey);
      }
      setSuccessMsg(
        data.message ||
          'Tiket survei berhasil diajukan ke Admin (WAITING_ADMIN_VERIFY).'
      );
      setTimeout(() => {
        navigate('/');
      }, 900);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengajukan tiket ke Admin.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 p-6 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <SurveyWizardHeader currentStep={4} survey={survey} surveyCode={surveyCode} />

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

        {/* Validation Banner */}
        <section
          className={`rounded-2xl p-4 shadow-sm border ${
            isReadyToSubmit
              ? 'bg-emerald-50/90 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
              : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30'
          }`}
          data-purpose="validation-success-banner"
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5 font-bold ${
                isReadyToSubmit ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            >
              {isReadyToSubmit ? '✓' : '!'}
            </div>
            <div className="flex-1">
              <h3
                className={`text-sm font-bold leading-snug ${
                  isReadyToSubmit
                    ? 'text-emerald-900 dark:text-emerald-200'
                    : 'text-amber-900 dark:text-amber-200'
                }`}
              >
                {isReadyToSubmit
                  ? 'Syarat Pengajuan Terpenuhi: 100% Peralatan Lolos Uji & 2 Surat Wajib Terunggah'
                  : 'Beberapa Syarat Pengajuan Belum Lengkap'}
              </h3>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  isReadyToSubmit
                    ? 'text-emerald-800 dark:text-emerald-300/90'
                    : 'text-amber-800 dark:text-amber-300/90'
                }`}
              >
                {isReadyToSubmit
                  ? `Seluruh peralatan siap (${mainItems.length} Alat Utama Lolos & ${supportItems.length} Paket Pendukung Siap) dan 2 Dokumen Wajib telah terunggah. Tiket siap diajukan ke Admin.`
                  : `Status Surat Wajib: ${mandatoryUploadedCount}/2 terunggah. Status Peralatan Siap: ${
                      allEquipmentReady ? 'Ya' : 'Belum Lengkap'
                    }. Pastikan kedua surat wajib terunggah di Langkah 2 dan seluruh alat lolos di Langkah 3.`}
              </p>
            </div>
          </div>
        </section>

        {/* TwoColumnSummarySection */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1 */}
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between"
            data-purpose="survey-team-summary"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      Identitas, Divisi, Wilayah &amp; Tim
                    </h3>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500">
                      Ringkasan Data Langkah 1
                    </p>
                  </div>
                </div>
                <Link
                  to={`/surveys/${surveyCode}/step1`}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                >
                  Edit Langkah 1
                </Link>
              </div>

              <div className="space-y-3 py-3 border-b border-slate-200 dark:border-slate-800 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                    KODE TIKET &amp; KEGIATAN
                  </span>
                  <p className="font-bold text-slate-900 dark:text-slate-100 text-sm mt-0.5">
                    {survey?.surveyCode || surveyCode}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                    {survey?.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                      Divisi: {survey?.division || 'METEOROLOGI'}
                    </span>
                    {surveyMatras.map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30"
                      >
                        Matra: {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                    WILAYAH ADMINISTRATIF &amp; KOORDINAT
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1 text-[11px]">
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200 dark:border-slate-700/80">
                      <span className="text-slate-400 dark:text-slate-500 block text-[9px] uppercase">
                        Provinsi
                      </span>
                      <strong className="text-slate-800 dark:text-slate-100">
                        {survey?.province || '-'}
                      </strong>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200 dark:border-slate-700/80">
                      <span className="text-slate-400 dark:text-slate-500 block text-[9px] uppercase">
                        Kota / Kabupaten
                      </span>
                      <strong className="text-slate-800 dark:text-slate-100">
                        {survey?.city || '-'}
                      </strong>
                    </div>
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200 dark:border-slate-700/80">
                      <span className="text-slate-400 dark:text-slate-500 block text-[9px] uppercase">
                        Kecamatan
                      </span>
                      <strong className="text-slate-800 dark:text-slate-100">
                        {survey?.district || '-'}
                      </strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300 mt-1.5">
                    <strong>Detail Lokasi:</strong>{' '}
                    {survey?.locationDetail || survey?.locationName}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                    Koordinat: ({survey?.latitude}, {survey?.longitude})
                  </p>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                    JADWAL RENCANA OPERASIONAL
                  </span>
                  <div className="mt-1 flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80">
                    <strong className="text-slate-800 dark:text-slate-100 font-mono text-xs">
                      {formatDate(survey?.plannedDeparture)} s/d{' '}
                      {formatDate(survey?.plannedReturn)}
                    </strong>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                      Jadwal Rencana
                    </span>
                  </div>
                </div>
              </div>

              {/* Team Composition */}
              <div className="pt-3">
                <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider block mb-2">
                  KOMPOSISI PERSONEL TIM ({(survey?.teamMembers?.length || 0) + 1} Orang)
                </span>
                <div className="p-2.5 rounded-xl bg-blue-50/60 dark:bg-indigo-500/15 border border-blue-100 dark:border-indigo-500/30 flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-blue-600 dark:bg-indigo-600 text-white font-semibold text-xs flex items-center justify-center shrink-0">
                      KT
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {survey?.leaderName || '-'}
                      </h5>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        NIP: {survey?.leaderNip || '-'} • Instansi: BMKG
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-blue-600 dark:bg-indigo-600 text-white text-[10px] font-bold rounded">
                    KETUA TIM
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {(survey?.teamMembers || []).map((m, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <p className="font-bold text-slate-800 dark:text-slate-100 text-[11px] truncate">
                          {m.memberName}
                        </p>
                        <span className="px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold border border-indigo-200 dark:border-indigo-500/30 shrink-0">
                          {m.institution || 'BMKG'}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        NIP: {m.memberNip || '- (Non-NIP)'} • {m.roleInTeam}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2 */}
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between"
            data-purpose="document-compliance-summary"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      Status 4 Dokumen Surat (2 Wajib + 2 Opsional)
                    </h3>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      Surat Wajib: {mandatoryUploadedCount} / 2 Terunggah
                    </p>
                  </div>
                </div>
                <Link
                  to={`/surveys/${surveyCode}/step2`}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30"
                >
                  Edit Langkah 2
                </Link>
              </div>

              <div className="pt-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider">
                    KELENGKAPAN SURAT WAJIB
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {mandatoryUploadedCount} / 2 Terunggah ({mandatoryUploadedCount * 50}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-2 rounded-full"
                    style={{ width: `${mandatoryUploadedCount * 50}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-3">
                {DOC_LABELS.map((item) => {
                  const doc = documents.find((d) => d.docType === item.docType);
                  const isUploaded = Boolean(doc?.isUploaded && doc?.fileUrl);
                  return (
                    <div
                      key={item.docType}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        isUploaded
                          ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-500/10'
                          : item.required
                          ? 'border-rose-200 dark:border-rose-500/30 bg-rose-50/30 dark:bg-rose-500/10'
                          : 'border-slate-200 dark:border-slate-700/80 bg-slate-50/50 dark:bg-slate-800/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h5 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                            {item.label}
                          </h5>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase ${
                              item.required
                                ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {item.required ? 'WAJIB' : 'OPSIONAL'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                          No: {doc?.documentNumber || '-'}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                          isUploaded
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : item.required
                            ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {isUploaded
                          ? 'Terunggah'
                          : item.required
                          ? 'Belum Diunggah'
                          : 'Tidak Diunggah'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
              <span>Diunggah oleh USER &amp; diverifikasi ADMIN</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                {mandatoryUploadedCount === 2
                  ? 'Berkas Wajib Lengkap'
                  : 'Lengkapi 2 Surat Wajib'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Rekapitulasi Alat Siap Berangkat */}
        <section
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm"
          data-purpose="equipment-test-results-table"
        >
          <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                Card 3: Rekapitulasi Hasil Uji Alat Siap Berangkat
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daftar Alat Utama (termasuk No. BMN &amp; tanggal uji fungsi) dan Paket Set Alat
                Pendukung.
              </p>
            </div>
            <div className="flex items-center flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-semibold">
                {mainItems.length} Alat Utama
              </span>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 font-semibold">
                {supportItems.length} Paket Pendukung (Set)
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
                  <th className="py-3 px-4 w-12 text-center">NO</th>
                  <th className="py-3 px-4">KODE, NAMA &amp; NO. BMN</th>
                  <th className="py-3 px-4">MATRA / KATEGORI</th>
                  <th className="py-3 px-4">TGL UJI &amp; KETERANGAN</th>
                  <th className="py-3 px-4 text-center">STATUS UJI</th>
                  <th className="py-3 px-4 text-center">QTY</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {mainItems.map((m, i) => (
                  <tr
                    key={m.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition"
                  >
                    <td className="py-3 px-4 text-center text-slate-400 dark:text-slate-500 font-mono font-medium">
                      {String(i + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {m.mainUnit.equipmentCode} — {m.mainUnit.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        No. BMN: {m.mainUnit.bmnNumber || '- (Opsional)'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-semibold text-[10px]">
                        {m.mainUnit.matra || 'DARAT'} • Utama
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-600 dark:text-slate-300">
                      <div className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                        Tgl Uji: {formatDate(m.testedAt)}
                        {m.testVoltage ? ` • Voltase/Kondisi: ${m.testVoltage}` : ''}
                      </div>
                      <div>{m.preTestNotes || '-'}</div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          m.preTestStatus === 'LOLOS'
                            ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : m.preTestStatus === 'TERKENDALA'
                            ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {m.preTestStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold font-mono text-slate-800 dark:text-slate-100">
                      1 Unit
                    </td>
                  </tr>
                ))}

                {supportItems.map((s, i) => (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition"
                  >
                    <td className="py-3 px-4 text-center text-slate-400 dark:text-slate-500 font-mono font-medium">
                      {String(mainItems.length + i + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900 dark:text-slate-100">
                        {s.supportCatalog.name}
                      </div>
                      <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                        Alat Pendukung (Tanpa BMN)
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-[10px]">
                        Alat Pendukung
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-600 dark:text-slate-300">
                      {s.preCheckNotes || 'Paket Set lengkap siap dibawa'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                        {s.preCheckStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold font-mono text-slate-800 dark:text-slate-100">
                      {s.qtyBrought} {s.supportCatalog.unit || 'Set'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Prominent Primary Action */}
        <section
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col items-center text-center space-y-4"
          data-purpose="survey-final-submission"
        >
          <div className="max-w-xl">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Siap untuk Mengajukan Tiket ke Verifikasi Admin?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Setelah diajukan, status tiket berubah menjadi{' '}
              <strong className="text-slate-800 dark:text-slate-200 font-mono">
                WAITING_ADMIN_VERIFY
              </strong>{' '}
              dan Admin akan memverifikasi 2 surat wajib serta melakukan persetujuan keberangkatan.
            </p>
          </div>
          <div className="w-full max-w-md pt-2">
            <button
              type="button"
              disabled={submitting || !isReadyToSubmit}
              onClick={handleFinalSubmit}
              className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 shadow-md transition ${
                isReadyToSubmit
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>
                {submitting
                  ? 'Mengajukan Tiket ke Admin...'
                  : isReadyToSubmit
                  ? 'Ajukan Verifikasi ke Admin'
                  : 'Lengkapi 2 Surat Wajib & 100% Uji Alat untuk Mengajukan'}
              </span>
            </button>
          </div>
        </section>

        <footer
          className="pt-2 pb-10 flex items-center justify-between"
          data-purpose="survey-step-footer-actions"
        >
          <Link
            to={`/surveys/${surveyCode}/step3`}
            className="border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-xs"
          >
            <span>← Ubah Daftar Alat (Langkah 3)</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-xs"
            >
              <span>Simpan Draf</span>
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Step4ReviewSubmit;
