import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import { Survey } from '../../types/domain';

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
  const uploadedDocsCount =
    (approvalDoc?.isUploaded ? 1 : 0) + (bmnDoc?.isUploaded ? 1 : 0);

  const allMainLolos =
    mainItems.length > 0 && mainItems.every((m) => m.preTestStatus === 'LOLOS');
  const allSupportSiap =
    supportItems.every((s) => s.preCheckStatus === 'SIAP');
  const hasAnyEquipment = mainItems.length > 0 || supportItems.length > 0;
  const allEquipmentReady =
    hasAnyEquipment &&
    mainItems.every((m) => m.preTestStatus === 'LOLOS') &&
    allSupportSiap;
  const isReadyToSubmit = allEquipmentReady && uploadedDocsCount === 2;

  const formatDate = (iso?: string) => {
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
      className={`min-h-screen flex flex-col bg-[#f8fafc] text-slate-800 antialiased transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-6 space-y-6">
        {/* BEGIN: StepperWizard */}
        <section
          className="bg-white rounded-2xl border border-[#ECEEF2] p-5 shadow-sm"
          data-purpose="survey-stepper-progress"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-center">
            <Link
              to={`/surveys/${surveyCode}/step1`}
              className="flex items-center gap-3 hover:opacity-80 transition"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200">
                ✓
              </div>
              <div>
                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                  LANGKAH 1
                </p>
                <h5 className="text-xs font-semibold text-slate-800">Lokasi &amp; Tim</h5>
                <p className="text-[11px] text-slate-500">Selesai ✓</p>
              </div>
            </Link>

            <Link
              to={`/surveys/${surveyCode}/step2`}
              className="flex items-center gap-3 hover:opacity-80 transition"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200">
                ✓
              </div>
              <div>
                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                  LANGKAH 2
                </p>
                <h5 className="text-xs font-semibold text-slate-800">Dokumen Surat</h5>
                <p className="text-[11px] text-slate-500">
                  {uploadedDocsCount}/2 Terunggah ✓
                </p>
              </div>
            </Link>

            <Link
              to={`/surveys/${surveyCode}/step3`}
              className="flex items-center gap-3 hover:opacity-80 transition"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200">
                ✓
              </div>
              <div>
                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                  LANGKAH 3
                </p>
                <h5 className="text-xs font-semibold text-slate-800">Uji Alat</h5>
                <p className="text-[11px] text-slate-500">Selesai ✓</p>
              </div>
            </Link>

            <div className="flex items-center gap-3 bg-indigo-50/60 p-2.5 rounded-xl border border-indigo-200">
              <div className="w-8 h-8 rounded-full bg-[#434ce8] text-white flex items-center justify-center shrink-0 font-bold text-xs shadow-sm">
                4
              </div>
              <div>
                <p className="text-[10px] font-bold text-[#434ce8] uppercase tracking-wider">
                  TAHAP AKTIF
                </p>
                <h5 className="text-xs font-bold text-slate-900">Tinjau &amp; Ajukan</h5>
                <p className="text-[11px] text-[#434ce8] font-medium">Aktif</p>
              </div>
            </div>
          </div>
        </section>
        {/* END: StepperWizard */}

        {/* BEGIN: PageTitleHeader with Status Badge */}
        <section
          className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
          data-purpose="survey-metadata-header"
        >
          <div>
            <div className="flex items-center flex-wrap gap-2.5">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Langkah 4: Tinjau &amp; Ajukan ke Admin
              </h2>
              <span className="px-2.5 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-[#ECEEF2] font-mono">
                {surveyCode}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                METEOROLOGI &amp; GEOFISIKA
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
              Periksa kembali ringkasan survei, kepemilikan 2 surat resmi, dan verifikasi kesiapan alat sebelum mengajukan tiket ke Admin.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start md:self-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              STATUS TIKET: {survey?.status || 'DRAFT'} ({surveyCode})
            </span>
          </div>
        </section>
        {/* END: PageTitleHeader */}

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

        {/* BEGIN: Validation Banner */}
        <section
          className={`rounded-2xl p-4 shadow-sm border ${
            isReadyToSubmit
              ? 'bg-emerald-50/90 border-emerald-200'
              : 'bg-amber-50 border-amber-200'
          }`}
          data-purpose="validation-success-banner"
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5 ${
                isReadyToSubmit ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            >
              {isReadyToSubmit ? '✓' : '⚠️'}
            </div>
            <div className="flex-1">
              <h3
                className={`text-sm font-bold leading-snug ${
                  isReadyToSubmit ? 'text-emerald-900' : 'text-amber-900'
                }`}
              >
                {isReadyToSubmit
                  ? '✓ Syarat Pengajuan Terpenuhi: 100% Peralatan Lolos Uji Kesiapan & 2 Dokumen Lengkap'
                  : '⚠️ Beberapa Syarat Pengajuan Belum Lengkap'}
              </h3>
              <p
                className={`text-xs mt-1 leading-relaxed ${
                  isReadyToSubmit ? 'text-emerald-800' : 'text-amber-800'
                }`}
              >
                {isReadyToSubmit
                  ? `100% peralatan telah lolos uji kesiapan (${mainItems.length} Alat Utama Lolos & ${supportItems.length} Alat Pendukung Siap) dan 2 Dokumen Surat resmi telah terunggah (isUploaded: true). Tiket siap diajukan ke Admin.`
                  : `Status Surat: ${uploadedDocsCount}/2 terunggah. Status Alat Utama Lolos: ${
                      allMainLolos ? 'Ya' : 'Belum'
                    }. Pastikan seluruh syarat terpenuhi.`}
              </p>
            </div>
          </div>
        </section>
        {/* END: Validation Banner */}

        {/* BEGIN: TwoColumnSummarySection (Card 1 & Card 2) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Identitas Survei & Jadwal Rencana */}
          <div
            className="bg-white rounded-2xl border border-[#ECEEF2] p-5 shadow-sm flex flex-col justify-between"
            data-purpose="survey-team-summary"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#ECEEF2]">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      Identitas Survei &amp; Jadwal Rencana
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Ringkasan Lokasi, Jadwal &amp; Tim Lapangan
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 border border-[#ECEEF2]">
                  Langkah 1
                </span>
              </div>

              <div className="space-y-3 py-3 border-b border-[#ECEEF2] text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    KODE TIKET &amp; KEGIATAN
                  </span>
                  <p className="font-bold text-slate-900 text-sm mt-0.5">
                    {survey?.surveyCode || surveyCode}
                  </p>
                  <p className="text-xs text-slate-700 font-medium">
                    {survey?.title || 'Kalibrasi & Interkomparasi Sensor AWS Kemayoran'}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    STASIUN &amp; KOORDINAT
                  </span>
                  <p className="font-bold text-slate-800 mt-0.5">
                    {survey?.stationCode || 'LOKASI MANDIRI'}{' '}
                    {survey?.station?.wmoId ? `(${survey.station.wmoId})` : ''}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    {survey?.locationName} ({survey?.latitude}, {survey?.longitude})
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    JADWAL RENCANA OPERASIONAL
                  </span>
                  <div className="mt-1 flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-[#ECEEF2]">
                    <strong className="text-slate-800 font-mono text-xs">
                      {formatDate(survey?.plannedDeparture)} s/d{' '}
                      {formatDate(survey?.plannedReturn)}
                    </strong>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      Jadwal Rencana
                    </span>
                  </div>
                </div>
              </div>

              {/* Team Composition */}
              <div className="pt-3">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-2">
                  KOMPOSISI TIM LAPANGAN
                </span>
                <div className="p-2.5 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-semibold text-xs flex items-center justify-center shrink-0">
                      KT
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-900">
                        {survey?.leaderName || 'Budi Santoso, S.Tr.'}
                      </h5>
                      <p className="text-[10px] text-slate-500 font-mono">
                        NIP: {survey?.leaderNip || '199104102015031004'}
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 bg-blue-600 text-white text-[10px] font-bold rounded">
                    KETUA TIM
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {(survey?.teamMembers || []).map((m, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-slate-50 border border-[#ECEEF2]"
                    >
                      <p className="font-bold text-slate-800 text-[11px] truncate">
                        {m.memberName}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">{m.memberNip}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-[#ECEEF2] flex items-center justify-between text-[11px] text-slate-500">
              <span>Data Geospasial &amp; Tim Terverifikasi</span>
              <span className="flex items-center gap-1 font-semibold text-emerald-600">
                ✓ {(survey?.teamMembers?.length || 0) + 1} Personel Siap
              </span>
            </div>
          </div>

          {/* Card 2: Dokumen Surat Terunggah (2 Slot: isUploaded: true) */}
          <div
            className="bg-white rounded-2xl border border-[#ECEEF2] p-5 shadow-sm flex flex-col justify-between"
            data-purpose="document-compliance-summary"
          >
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#ECEEF2]">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      Dokumen Surat Terunggah (2 Slot)
                    </h3>
                    <p className="text-[11px] text-emerald-600 font-medium">
                      {uploadedDocsCount} dari 2 Persyaratan Terpenuhi ({uploadedDocsCount * 50}%
                      Lengkap)
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Langkah 2
                </span>
              </div>

              <div className="pt-3 pb-3 border-b border-[#ECEEF2]">
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-500 uppercase text-[10px] tracking-wider">
                    STATUS KELENGKAPAN BERKAS
                  </span>
                  <span className="text-emerald-600">
                    {uploadedDocsCount} / 2 Terunggah ({uploadedDocsCount * 50}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden flex">
                  <div
                    className="bg-emerald-500 h-2 rounded-full"
                    style={{ width: `${uploadedDocsCount * 50}%` }}
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3">
                {/* Slot 1: Surat Persetujuan Unit */}
                <div className="p-3 rounded-xl border border-emerald-200/90 bg-emerald-50/30 flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-bold text-slate-800">
                      1. Surat Persetujuan Unit (APPROVAL_LETTER)
                    </h5>
                    <p className="text-[11px] text-slate-500 font-mono">
                      No: {approvalDoc?.documentNumber || 'SP.04/BMKG/II/2026'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      approvalDoc?.isUploaded
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {approvalDoc?.isUploaded ? '✓ isUploaded: true' : 'Belum Diunggah'}
                  </span>
                </div>

                {/* Slot 2: Surat Izin Keluar BMN / Surat Jalan */}
                <div className="p-3 rounded-xl border border-emerald-200/90 bg-emerald-50/30 flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-bold text-slate-800">
                      2. Surat Izin Keluar BMN / Surat Jalan (BMN_EXIT_PERMIT)
                    </h5>
                    <p className="text-[11px] text-slate-500 font-mono">
                      No: {bmnDoc?.documentNumber || '408/BMN/LOG/II/2026'}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      bmnDoc?.isUploaded
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {bmnDoc?.isUploaded ? '✓ isUploaded: true' : 'Belum Diunggah'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 mt-3 border-t border-[#ECEEF2] flex items-center justify-between text-[11px] text-slate-500">
              <span>Diunggah oleh USER &amp; menunggu verifikasi ADMIN</span>
              <span className="flex items-center gap-1.5 font-semibold text-emerald-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {uploadedDocsCount === 2 ? 'Semua Berkas Lengkap' : 'Perlu Dilengkapi'}
              </span>
            </div>
          </div>
        </div>
        {/* END: TwoColumnSummarySection */}

        {/* BEGIN: Card 3: Rekapitulasi Alat Siap Berangkat */}
        <section
          className="bg-white rounded-2xl border border-[#ECEEF2] overflow-hidden shadow-sm"
          data-purpose="equipment-test-results-table"
        >
          <div className="p-5 border-b border-[#ECEEF2] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 leading-snug">
                Card 3: Rekapitulasi Alat Siap Berangkat
              </h3>
              <p className="text-xs text-slate-500">
                Daftar peralatan utama dan pendukung yang telah diuji pada Langkah 3
              </p>
            </div>
            <div className="flex items-center flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                {mainItems.length} Alat Utama
              </span>
              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                {supportItems.length} Alat Pendukung
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-[#ECEEF2] text-slate-500 uppercase font-semibold text-[10px] tracking-wider">
                  <th className="py-3 px-4 w-12 text-center">NO</th>
                  <th className="py-3 px-4">KODE &amp; NAMA INSTRUMEN / PERALATAN</th>
                  <th className="py-3 px-4">KATEGORI</th>
                  <th className="py-3 px-4">CATATAN HASIL DIAGNOSTIK</th>
                  <th className="py-3 px-4 text-center">STATUS UJI</th>
                  <th className="py-3 px-4 text-center">QTY</th>
                  <th className="py-3 px-4 text-center">KEPUTUSAN BAWA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF2] text-slate-700">
                {mainItems.map((m, i) => (
                  <tr key={m.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 text-center text-slate-400 font-mono font-medium">
                      {String(i + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">
                        {m.mainUnit.equipmentCode} ({m.mainUnit.name})
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Alat Utama • BMN: {m.mainUnit.bmnNumber || '- (Opsional)'}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium text-[10px]">
                        Alat Utama
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      {m.preTestNotes || 'Lolos pengecekan fungsi laboratorium'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ✓ {m.preTestStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold font-mono text-slate-800">
                      1 Unit
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        DIBAWA
                      </span>
                    </td>
                  </tr>
                ))}

                {supportItems.map((s, i) => (
                  <tr key={s.id} className="hover:bg-slate-50/60 transition">
                    <td className="py-3 px-4 text-center text-slate-400 font-mono font-medium">
                      {String(mainItems.length + i + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{s.supportCatalog.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Alat Pendukung • Perkakas Lapangan
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium text-[10px]">
                        Alat Pendukung
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      {s.preCheckNotes || 'Jumlah fisik perkakas lengkap'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        ✓ {s.preCheckStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold font-mono text-slate-800">
                      {s.qtyBrought} {s.supportCatalog.unit}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        DIBAWA
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        {/* END: Card 3 */}

        {/* BEGIN: Section Prominent Primary Action */}
        <section
          className="bg-white rounded-2xl border border-[#ECEEF2] p-6 shadow-sm flex flex-col items-center text-center space-y-4"
          data-purpose="survey-final-submission"
        >
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-[#434ce8] flex items-center justify-center text-2xl shadow-xs">
            🚀
          </div>
          <div className="max-w-xl">
            <h3 className="text-base font-bold text-slate-900">
              Siap untuk Mengajukan Tiket ke Verifikasi Admin?
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Setelah diajukan, status tiket berubah menjadi{' '}
              <strong className="text-slate-800 font-mono">WAITING_ADMIN_VERIFY</strong> dan Admin
              akan memeriksa keabsahan surat serta menjalankan transaksi kunci stok sebelum tim
              berangkat.
            </p>
          </div>
          <div className="w-full max-w-md pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinalSubmit}
              className="w-full bg-[#434ce8] hover:bg-[#3940cf] text-white py-3.5 px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2.5 shadow-md hover:shadow-lg transition cursor-pointer"
            >
              <span>🚀</span>
              <span>
                {submitting
                  ? 'Mengajukan Tiket ke Admin...'
                  : 'Ajukan Verifikasi ke Admin (Ubah Status ke WAITING_ADMIN_VERIFY)'}
              </span>
            </button>
          </div>
        </section>
        {/* END: Section Prominent Primary Action */}

        {/* BEGIN: StickyFooterFormActions */}
        <footer
          className="pt-2 pb-10 flex items-center justify-between"
          data-purpose="survey-step-footer-actions"
        >
          <Link
            to={`/surveys/${surveyCode}/step3`}
            className="border border-[#ECEEF2] hover:bg-white bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-xs"
          >
            <span>← Ubah Daftar Alat (Langkah 3)</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="border border-[#ECEEF2] hover:bg-slate-50 bg-white text-slate-700 px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-xs"
            >
              <span>Simpan Draf</span>
            </Link>
          </div>
        </footer>
        {/* END: StickyFooterFormActions */}
      </main>
    </div>
  );
};

export default Step4ReviewSubmit;
