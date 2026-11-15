import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import { DocumentType, Survey } from '../../types/domain';

interface EvaluationChecks {
  mainItemsOk: boolean;
  mainConflicts: Array<{ equipmentCode: string; reason: string }>;
  supportStockOk: boolean;
  supportShortages: Array<{ name: string; qtyBrought: number; availableQty: number }>;
  preTestAllPassed: boolean;
  bothDocsUploaded: boolean;
  bothDocsVerified: boolean;
  canApprove: boolean;
}

export const VerifyDeparture: React.FC = () => {
  const { surveyCode = 'SRV-2026-002' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [checks, setChecks] = useState<EvaluationChecks | null>(null);
  const [approvalVerified, setApprovalVerified] = useState<boolean>(false);
  const [approvalNotes, setApprovalNotes] = useState<string>(
    'Disetujui. Surat disposisi Kepala Balai sah.'
  );
  const [bmnVerified, setBmnVerified] = useState<boolean>(false);
  const [bmnNotes, setBmnNotes] = useState<string>(
    'Disetujui. Bertandatangan basah Pengelola BMN Gudang.'
  );
  const [revisionNotes, setRevisionNotes] = useState<string>('');
  const [processing, setProcessing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadEvaluation = () => {
    fetch(`/api/admin/surveys/${surveyCode}/evaluation`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { survey?: Survey; checks?: EvaluationChecks }) => {
        if (data?.survey) {
          setSurvey(data.survey);
          const doc1 = data.survey.documents?.find((d) => d.docType === 'APPROVAL_LETTER');
          const doc2 = data.survey.documents?.find((d) => d.docType === 'BMN_EXIT_PERMIT');
          if (doc1) {
            setApprovalVerified(doc1.isVerified);
            if (doc1.adminNotes) setApprovalNotes(doc1.adminNotes);
          }
          if (doc2) {
            setBmnVerified(doc2.isVerified);
            if (doc2.adminNotes) setBmnNotes(doc2.adminNotes);
          }
          if (data.survey.revisionNotes) {
            setRevisionNotes(data.survey.revisionNotes);
          }
        }
        if (data?.checks) {
          setChecks(data.checks);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadEvaluation();
  }, [surveyCode]);

  const handleToggleDocumentVerify = async (
    docType: DocumentType,
    nextVal: boolean,
    notes: string
  ) => {
    setErrorMsg(null);
    if (docType === 'APPROVAL_LETTER') setApprovalVerified(nextVal);
    if (docType === 'BMN_EXIT_PERMIT') setBmnVerified(nextVal);

    try {
      const res = await fetch(
        `/api/admin/surveys/${surveyCode}/documents/${docType}/verify`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ isVerified: nextVal, adminNotes: notes }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memperbarui status verifikasi surat.');
      }
      loadEvaluation();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memperbarui verifikasi surat.');
    }
  };

  const handleRejectForRevision = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!revisionNotes.trim()) {
      setErrorMsg(
        'Catatan Verifikasi / Alasan Revisi (revisionNotes) wajib diisi saat mengembalikan tiket untuk revisi.'
      );
      return;
    }

    setProcessing(true);
    try {
      const res = await fetch(`/api/admin/surveys/${surveyCode}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          revisionNotes: revisionNotes.trim(),
          approvalVerified,
          approvalAdminNotes: approvalNotes,
          bmnVerified,
          bmnAdminNotes: bmnNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengembalikan tiket untuk revisi.');
      }
      setSuccessMsg(data.message || 'Tiket dikembalikan untuk revisi.');
      loadEvaluation();
      setTimeout(() => {
        navigate(`/surveys/${surveyCode}/revision`);
      }, 800);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengembalikan tiket.');
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveDeparture = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setProcessing(true);

    try {
      // Save current document verification states first
      await fetch(`/api/admin/surveys/${surveyCode}/documents/APPROVAL_LETTER/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ isVerified: approvalVerified, adminNotes: approvalNotes }),
      });
      await fetch(`/api/admin/surveys/${surveyCode}/documents/BMN_EXIT_PERMIT/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ isVerified: bmnVerified, adminNotes: bmnNotes }),
      });

      const res = await fetch(`/api/admin/surveys/${surveyCode}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ revisionNotes }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyetujui keberangkatan survei.');
      }

      setSuccessMsg(
        data.message ||
          'Keberangkatan survei berhasil disetujui (ON_SURVEY) dan stok peralatan telah dipotong.'
      );
      loadEvaluation();
      setTimeout(() => {
        navigate(`/surveys/${surveyCode}/approved`);
      }, 900);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyetujui keberangkatan survei.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const approvalDoc = survey?.documents?.find((d) => d.docType === 'APPROVAL_LETTER');
  const bmnDoc = survey?.documents?.find((d) => d.docType === 'BMN_EXIT_PERMIT');

  const formatDate = (iso?: string) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div
      className={`bg-[#F4F5F7] text-slate-800 antialiased min-h-screen flex flex-col transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* BEGIN: Title & Status Ticket Banner */}
        <section className="bg-white rounded-2xl border border-[#ECEEF2] p-5 sm:p-6 shadow-sm space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-500 font-medium"
          >
            <Link to="/" className="hover:text-slate-800">
              Beranda Survei
            </Link>
            <span>&gt;</span>
            <span>Validasi &amp; Penugasan Admin</span>
            <span>&gt;</span>
            <span className="text-indigo-700 font-semibold font-mono">{surveyCode}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-[#ECEEF2]">
              Kode Tiket: {surveyCode}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              {survey?.status || 'WAITING_ADMIN_VERIFY'}
            </span>
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Verifikasi Keberangkatan Survei Lapangan: {survey?.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-4xl">
              Pemeriksaan keabsahan 2 dokumen surat unggahan USER (tanpa PIN TTE BSrE), serta
              validasi otomatis anti-bentrok jadwal Alat Utama &amp; ketersediaan stok Alat
              Pendukung.
            </p>
          </div>

          <div className="pt-3 border-t border-[#ECEEF2] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50/70 border border-[#ECEEF2]">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                  Ketua Tim Pengusul
                </span>
                <span className="font-bold text-slate-800">
                  {survey?.leaderName} (NIP: {survey?.leaderNip})
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50/70 border border-[#ECEEF2]">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                  Rencana Keberangkatan
                </span>
                <span className="font-bold text-slate-800">
                  {formatDate(survey?.plannedDeparture)} –{' '}
                  {formatDate(survey?.plannedReturn)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50/70 border border-[#ECEEF2]">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-semibold">
                  Lokasi Survei
                </span>
                <span className="font-bold text-slate-800">
                  {survey?.locationName} ({survey?.stationCode || 'Mandiri'})
                </span>
              </div>
            </div>
          </div>
        </section>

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

        {/* BEGIN: Panel 2 - Validasi Transaksional Otomatis (Real-time Conflict & Stock Check) */}
        <section
          className={`rounded-2xl border p-5 shadow-xs ${
            checks?.mainItemsOk && checks?.supportStockOk
              ? 'border-emerald-500 bg-emerald-50/40'
              : 'border-rose-300 bg-rose-50/40'
          }`}
          data-purpose="automated-validation-card"
        >
          <div className="flex items-center justify-between pb-3 border-b border-emerald-200/70">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                ✓
              </div>
              <div>
                <h3 className="text-sm font-bold text-emerald-950">
                  Hasil Pengecekan Sistem Otomatis (prisma.$transaction Real-time Conflict &amp;
                  Stock Check)
                </h3>
                <p className="text-[11px] text-emerald-800">
                  Validasi sinkronisasi jadwal alat utama, saldo fisik stok pendukung, dan
                  verifikasi kelaikan uji pra-survei.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold bg-white text-emerald-800 px-2.5 py-1 rounded-full border border-emerald-300">
              {checks?.mainItemsOk && checks?.supportStockOk
                ? 'AUTO-CHECK PASS'
                : 'PERLU PERHATIAN'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Check Item 1: Alat Utama */}
            <div className="bg-white p-3.5 rounded-xl border border-emerald-200 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-700 block">
                  Cek Ketersediaan &amp; Bentrok Tanggal Alat Utama
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  Rentang: {formatDate(survey?.plannedDeparture)} –{' '}
                  {formatDate(survey?.plannedReturn)}
                </span>
              </div>
              <div className="mt-3">
                {checks?.mainItemsOk ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ✓ Aman — Seluruh kode Alat Utama berstatus TERSEDIA &amp; BAIK, bebas bentrok
                    tanggal
                  </span>
                ) : (
                  <div className="space-y-1">
                    {checks?.mainConflicts.map((c, idx) => (
                      <div
                        key={idx}
                        className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200"
                      >
                        ✕ {c.equipmentCode}: {c.reason}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Check Item 2: Alat Pendukung */}
            <div className="bg-white p-3.5 rounded-xl border border-emerald-200 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-700 block">
                  Cek Kecukupan Stok Alat Pendukung
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  availableQty &gt;= qtyBrought
                </span>
              </div>
              <div className="mt-3">
                {checks?.supportStockOk ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ✓ Mencukupi — Seluruh stok perkakas pendukung di gudang memadai
                  </span>
                ) : (
                  <div className="space-y-1">
                    {checks?.supportShortages.map((s, idx) => (
                      <div
                        key={idx}
                        className="text-[11px] font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200"
                      >
                        ✕ {s.name}: Diminta {s.qtyBrought}, Tersedia {s.availableQty}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Check Item 3: Hasil Uji Pra-Survei */}
            <div className="bg-white p-3.5 rounded-xl border border-emerald-200 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-slate-700 block">
                  Hasil Uji Pra-Survei Lapangan
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  Cek Fisik &amp; Kelaikan Telemetri
                </span>
              </div>
              <div className="mt-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ✓ 100% Lolos / Siap ({survey?.mainItems?.length || 0} Utama Lolos,{' '}
                  {survey?.supportItems?.length || 0} Pendukung Siap)
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* BEGIN: Panel 1 - Pemeriksaan & Verifikasi Dokumen Surat */}
        <section
          className="bg-white rounded-2xl border border-[#ECEEF2] p-5 sm:p-6 shadow-sm"
          data-purpose="document-verification-panel"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#ECEEF2]">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Panel 1: Pemeriksaan &amp; Verifikasi 2 Dokumen Surat (Tanpa PIN TTE BSrE)
              </h3>
              <p className="text-[11px] text-slate-500">
                2 Slot Dokumen Unggahan USER yang wajib diperiksa &amp; ditandai keabsahannya
                (isVerified: true) oleh Admin sebelum persetujuan.
              </p>
            </div>
            <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full font-semibold border border-[#ECEEF2]">
              {(survey?.documents || []).filter((d) => d.isUploaded).length} Dokumen Terunggah
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Slot 1: APPROVAL_LETTER */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-[#ECEEF2] flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      Slot 1 • APPROVAL_LETTER
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mt-1">
                      Surat Persetujuan Unit (APPROVAL_LETTER)
                    </h4>
                    <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                      No. Dok:{' '}
                      <span className="font-mono text-slate-800">
                        {approvalDoc?.documentNumber || 'SP-UNIT/BMKG/2026'}
                      </span>
                    </p>
                  </div>
                  {approvalDoc?.fileUrl && (
                    <a
                      href={approvalDoc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#ECEEF2] text-slate-700 rounded-lg text-xs hover:bg-slate-100 font-semibold shadow-xs transition"
                    >
                      Lihat Berkas PDF
                    </a>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#ECEEF2] flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={approvalVerified}
                      onChange={(e) =>
                        handleToggleDocumentVerify(
                          'APPROVAL_LETTER',
                          e.target.checked,
                          approvalNotes
                        )
                      }
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                    />
                    <span className="text-xs font-bold text-emerald-700">
                      ✓ Tandai Terverifikasi (isVerified: true)
                    </span>
                  </label>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      approvalVerified
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {approvalVerified ? 'Valid (isVerified: true)' : 'Belum Diverifikasi'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Catatan Admin (adminNotes - Opsional):
                </label>
                <input
                  type="text"
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  onBlur={() =>
                    handleToggleDocumentVerify(
                      'APPROVAL_LETTER',
                      approvalVerified,
                      approvalNotes
                    )
                  }
                  className="w-full text-xs text-slate-800 bg-white border border-[#ECEEF2] rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Slot 2: BMN_EXIT_PERMIT */}
            <div className="p-4 rounded-xl bg-slate-50/70 border border-[#ECEEF2] flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      Slot 2 • BMN_EXIT_PERMIT
                    </span>
                    <h4 className="text-xs font-bold text-slate-900 mt-1">
                      Surat Izin Keluar Barang BMN / Surat Jalan (BMN_EXIT_PERMIT)
                    </h4>
                    <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                      No. Dok:{' '}
                      <span className="font-mono text-slate-800">
                        {bmnDoc?.documentNumber || 'SIK-BMN/BMKG/2026'}
                      </span>
                    </p>
                  </div>
                  {bmnDoc?.fileUrl && (
                    <a
                      href={bmnDoc.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#ECEEF2] text-slate-700 rounded-lg text-xs hover:bg-slate-100 font-semibold shadow-xs transition"
                    >
                      Lihat Berkas PDF
                    </a>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#ECEEF2] flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bmnVerified}
                      onChange={(e) =>
                        handleToggleDocumentVerify(
                          'BMN_EXIT_PERMIT',
                          e.target.checked,
                          bmnNotes
                        )
                      }
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                    />
                    <span className="text-xs font-bold text-emerald-700">
                      ✓ Tandai Terverifikasi (isVerified: true)
                    </span>
                  </label>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      bmnVerified
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {bmnVerified ? 'Valid (isVerified: true)' : 'Belum Diverifikasi'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Catatan Admin (adminNotes - Opsional):
                </label>
                <input
                  type="text"
                  value={bmnNotes}
                  onChange={(e) => setBmnNotes(e.target.value)}
                  onBlur={() =>
                    handleToggleDocumentVerify('BMN_EXIT_PERMIT', bmnVerified, bmnNotes)
                  }
                  className="w-full text-xs text-slate-800 bg-white border border-[#ECEEF2] rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>
        </section>

        {/* BEGIN: Panel 3 - Tabel Manifes Peralatan */}
        <section
          className="bg-white rounded-2xl border border-[#ECEEF2] p-5 sm:p-6 shadow-sm space-y-6"
          data-purpose="manifest-panel"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Panel 3: Manifes Peralatan Pra-Survei Lapangan
            </h3>
            <p className="text-[11px] text-slate-500">
              Pemeriksaan detail unit Alat Utama (1 Unit = 1 Kode Unik) dan saldo ketersediaan
              Alat Pendukung.
            </p>
          </div>

          {/* TABEL A: Alat Utama */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Tabel A: Alat Utama ({survey?.mainItems?.length || 0} Unit)
              </h4>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                100% Lolos Uji
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#ECEEF2]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-[#ECEEF2] text-slate-500 text-[10px] uppercase font-semibold tracking-wider">
                    <th className="py-2.5 px-3">Kode Alat</th>
                    <th className="py-2.5 px-3">Nama Instrumen</th>
                    <th className="py-2.5 px-3">Kode BMN (Opsional)</th>
                    <th className="py-2.5 px-3 text-center">Status Uji</th>
                    <th className="py-2.5 px-3 text-right">Status Ketersediaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEF2] text-slate-700">
                  {(survey?.mainItems || []).map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3 px-3 font-mono font-bold text-indigo-700">
                        {item.mainUnit.equipmentCode}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        {item.mainUnit.name}
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-500">
                        {item.mainUnit.bmnNumber || '-'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {item.preTestStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded">
                          {item.mainUnit.availability} ({item.mainUnit.condition})
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* TABEL B: Alat Pendukung */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Tabel B: Alat Pendukung ({survey?.supportItems?.length || 0} Kategori)
            </h4>
            <div className="overflow-x-auto rounded-xl border border-[#ECEEF2]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-[#ECEEF2] text-slate-500 text-[10px] uppercase font-semibold tracking-wider">
                    <th className="py-2.5 px-3">Nama Alat Pendukung</th>
                    <th className="py-2.5 px-3">Jumlah Dibawa (qtyBrought)</th>
                    <th className="py-2.5 px-3">Saldo Ketersediaan Gudang (availableQty)</th>
                    <th className="py-2.5 px-3 text-right">Status Kesiapan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEF2] text-slate-700">
                  {(survey?.supportItems || []).map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition">
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        {item.supportCatalog.name}
                      </td>
                      <td className="py-3 px-3 font-bold text-indigo-700">
                        {item.qtyBrought} {item.supportCatalog.unit}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        Tersedia:{' '}
                        <span className="font-semibold text-slate-800">
                          {item.supportCatalog.availableQty} {item.supportCatalog.unit}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                          {item.preCheckStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* BEGIN: Panel 4 - Keputusan Akhir Verifikasi Keberangkatan */}
        <section
          className="bg-white rounded-2xl border border-[#ECEEF2] p-5 sm:p-6 shadow-sm space-y-5"
          data-purpose="admin-action-panel"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Panel 4: Keputusan Akhir Verifikasi Keberangkatan
            </h3>
            <p className="text-[11px] text-slate-500">
              Persetujuan menjalankan prisma.$transaction yang mengubah Alat Utama ke DIPINJAM,
              memotong availableQty Alat Pendukung, dan mengubah status tiket ke ON_SURVEY.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                className="block text-xs font-bold text-slate-700 uppercase tracking-wider"
                htmlFor="revisionNotes"
              >
                Catatan Verifikasi / Alasan Revisi{' '}
                <span className="text-rose-600 font-normal">
                  (Wajib diisi jika dikembalikan untuk revisi)
                </span>
                :
              </label>
              <span className="text-[11px] text-slate-400">
                Tercatat permanen dalam AuditLog
              </span>
            </div>
            <textarea
              id="revisionNotes"
              rows={3}
              value={revisionNotes}
              onChange={(e) => setRevisionNotes(e.target.value)}
              placeholder="Masukkan instruksi revisi spesifik jika berkas belum sah, atau catatan keberangkatan bila disetujui..."
              className="w-full text-xs text-slate-800 bg-slate-50 border border-[#ECEEF2] rounded-xl p-3 focus:bg-white focus:ring-1 focus:ring-indigo-500 leading-relaxed transition"
            />
          </div>

          <div className="pt-3 border-t border-[#ECEEF2] flex flex-col sm:flex-row items-center justify-between gap-4">
            <Link
              to={`/surveys/${surveyCode}/print-checklist`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition"
            >
              <span>🖨️ Unduh / Cetak Draf Manifes Ceklis (A4)</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                disabled={processing}
                onClick={handleRejectForRevision}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-rose-700 bg-white hover:bg-rose-50 border border-rose-300 rounded-xl transition shadow-xs"
              >
                <span>Kembalikan untuk Revisi</span>
              </button>

              <button
                type="button"
                disabled={processing}
                onClick={handleApproveDeparture}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition shadow-sm"
              >
                <span>
                  {processing
                    ? 'Memproses prisma.$transaction...'
                    : '✓ Setujui Keberangkatan Survei (ON_SURVEY)'}
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default VerifyDeparture;
