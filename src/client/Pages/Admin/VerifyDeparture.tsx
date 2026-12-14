import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Link, useNavigate } from '../../portal/portalRouter';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import StatusBadge from '../../components/StatusBadge';
import { DocumentType, parseSurveyMatras, Survey } from '../../types/domain';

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

const DOC_META: Array<{ docType: DocumentType; title: string; required: boolean }> = [
  {
    docType: 'APPROVAL_LETTER',
    title: '1. Surat Persetujuan Unit (Approval)',
    required: true,
  },
  {
    docType: 'BMN_EXIT_PERMIT',
    title: '2. Surat Izin Keluar Barang BMN',
    required: true,
  },
  {
    docType: 'REQUEST_LETTER',
    title: '3. Surat Permintaan Survei / Peminjaman Alat',
    required: false,
  },
  {
    docType: 'PKS_DOCUMENT',
    title: '4. Dokumen PKS (Perjanjian Kerja Sama)',
    required: false,
  },
];

export const VerifyDeparture: React.FC = () => {
  const { surveyCode = 'SRV-2026-002' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const navigate = useNavigate();

  const [survey, setSurvey] = useState<Survey | null>(null);
  const [checks, setChecks] = useState<EvaluationChecks | null>(null);
  const [pendingSurveys, setPendingSurveys] = useState<Survey[]>([]);
  const [docVerifyMap, setDocVerifyMap] = useState<Record<DocumentType, boolean>>({
    APPROVAL_LETTER: false,
    BMN_EXIT_PERMIT: false,
    REQUEST_LETTER: false,
    PKS_DOCUMENT: false,
  });
  const [docNotesMap, setDocNotesMap] = useState<Record<DocumentType, string>>({
    APPROVAL_LETTER: 'Disetujui. Surat persetujuan unit sah.',
    BMN_EXIT_PERMIT: 'Disetujui. Bertandatangan basah Pengelola BMN Gudang.',
    REQUEST_LETTER: '',
    PKS_DOCUMENT: '',
  });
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
          const nextVerified: Record<DocumentType, boolean> = {
            APPROVAL_LETTER: false,
            BMN_EXIT_PERMIT: false,
            REQUEST_LETTER: false,
            PKS_DOCUMENT: false,
          };
          const nextNotes: Record<DocumentType, string> = {
            APPROVAL_LETTER: 'Disetujui. Surat persetujuan unit sah.',
            BMN_EXIT_PERMIT: 'Disetujui. Bertandatangan basah Pengelola BMN Gudang.',
            REQUEST_LETTER: '',
            PKS_DOCUMENT: '',
          };
          for (const doc of data.survey.documents || []) {
            nextVerified[doc.docType] = doc.isVerified;
            if (doc.adminNotes !== null && doc.adminNotes !== undefined) {
              nextNotes[doc.docType] = doc.adminNotes;
            }
          }
          setDocVerifyMap(nextVerified);
          setDocNotesMap(nextNotes);
          setRevisionNotes(data.survey.revisionNotes || '');
        }
        if (data?.checks) {
          setChecks(data.checks);
        }
      })
      .catch(() => {});

    fetch('/api/dashboard', { credentials: 'include' })
      .then((res) => res.json())
      .then((data: { surveys?: Survey[] }) => {
        if (data?.surveys) {
          setPendingSurveys(
            data.surveys.filter((s) => s.status === 'WAITING_ADMIN_VERIFY')
          );
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    setErrorMsg(null);
    setSuccessMsg(null);
    loadEvaluation();
  }, [surveyCode]);

  const handleToggleDocumentVerify = async (
    docType: DocumentType,
    nextVal: boolean,
    notes: string
  ) => {
    setErrorMsg(null);
    setDocVerifyMap((prev) => ({ ...prev, [docType]: nextVal }));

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
      loadEvaluation();
    }
  };

  const isWaitingVerify = survey?.status === 'WAITING_ADMIN_VERIFY';
  const mandatoryVerified =
    docVerifyMap.APPROVAL_LETTER && docVerifyMap.BMN_EXIT_PERMIT;
  const canSubmitApproval = Boolean(
    isWaitingVerify &&
      mandatoryVerified &&
      checks?.mainItemsOk &&
      checks?.supportStockOk &&
      checks?.preTestAllPassed &&
      checks?.bothDocsUploaded
  );

  const handleRejectForRevision = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isWaitingVerify) {
      setErrorMsg(
        `Tiket ${surveyCode} saat ini berstatus ${survey?.status}, bukan WAITING_ADMIN_VERIFY.`
      );
      return;
    }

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
          approvalVerified: docVerifyMap.APPROVAL_LETTER,
          approvalAdminNotes: docNotesMap.APPROVAL_LETTER,
          bmnVerified: docVerifyMap.BMN_EXIT_PERMIT,
          bmnAdminNotes: docNotesMap.BMN_EXIT_PERMIT,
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

    if (!isWaitingVerify) {
      setErrorMsg(
        `Tiket ${surveyCode} saat ini berstatus ${survey?.status}, sehingga tidak dapat disetujui lagi.`
      );
      return;
    }

    if (!mandatoryVerified) {
      setErrorMsg(
        'Centang verifikasi (isVerified) pada kedua surat WAJIB (Surat Persetujuan Unit & Surat Izin Keluar BMN) terlebih dahulu.'
      );
      return;
    }

    setProcessing(true);
    try {
      // Pastikan state verifikasi terbaru tersimpan ke server
      await fetch(`/api/admin/surveys/${surveyCode}/documents/APPROVAL_LETTER/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          isVerified: docVerifyMap.APPROVAL_LETTER,
          adminNotes: docNotesMap.APPROVAL_LETTER,
        }),
      });
      await fetch(`/api/admin/surveys/${surveyCode}/documents/BMN_EXIT_PERMIT/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          isVerified: docVerifyMap.BMN_EXIT_PERMIT,
          adminNotes: docNotesMap.BMN_EXIT_PERMIT,
        }),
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

  const formatDate = (iso?: string | null) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const mainItems = survey?.mainItems || [];
  const bmnMainItems = mainItems.filter((m) => Boolean(m.mainUnit.bmnNumber));
  const nonBmnMainItems = mainItems.filter((m) => !m.mainUnit.bmnNumber);
  const surveyMatras = parseSurveyMatras(survey?.matras);

  return (
    <div
      className={`bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased min-h-screen flex flex-col transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Status Banner if ticket is NOT WAITING_ADMIN_VERIFY */}
        {survey && !isWaitingVerify && (
          <section className="bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/35 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-200 dark:bg-amber-500/25 text-amber-900 dark:text-amber-200">
                  STATUS SAAT INI: {survey.status}
                </span>
                <span className="text-xs font-bold text-amber-950 dark:text-amber-200">
                  Tiket {survey.surveyCode} tidak sedang menunggu verifikasi keberangkatan.
                </span>
              </div>
              <p className="text-xs text-amber-900 dark:text-amber-200/90">
                Tombol Setujui / Kembalikan Revisi dinonaktifkan karena status tiket bukan{' '}
                <code className="font-mono font-bold">WAITING_ADMIN_VERIFY</code>.
                {pendingSurveys.length > 0
                  ? ' Pilih tiket lain yang sedang menunggu verifikasi Admin di sebelah kanan.'
                  : ' Saat ini tidak ada tiket lain dengan status WAITING_ADMIN_VERIFY.'}
              </p>
            </div>
            {pendingSurveys.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {pendingSurveys.map((ps) => (
                  <Link
                    key={ps.surveyCode}
                    to={`/admin/surveys/${ps.surveyCode}/verify`}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition"
                  >
                    Verifikasi {ps.surveyCode} →
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Title & Status Ticket Banner */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium"
          >
            <Link to="/" className="hover:text-slate-800 dark:hover:text-slate-200">
              Beranda Survei
            </Link>
            <span>&gt;</span>
            <span>Validasi &amp; Penugasan Admin</span>
            <span>&gt;</span>
            <span className="text-indigo-700 dark:text-indigo-300 font-semibold font-mono">
              {surveyCode}
            </span>
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
              Kode Tiket: {surveyCode}
            </span>
            {survey && <StatusBadge status={survey.status} />}
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
              {survey?.division || 'METEOROLOGI'} ({surveyMatras.join(', ')})
            </span>
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Verifikasi Keberangkatan Survei Lapangan: {survey?.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-4xl">
              Verifikasi 2 surat wajib (dan cek surat opsional bila diunggah), serta pemeriksaan
              aset peralatan utama ber-Nomor BMN sebelum menyetujui keberangkatan.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-600 dark:text-slate-300">
            <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
              <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-semibold">
                Ketua Tim Pengusul
              </span>
              <span className="font-bold text-slate-800 dark:text-slate-100">
                {survey?.leaderName} (NIP: {survey?.leaderNip})
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
              <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-semibold">
                Rencana Keberangkatan
              </span>
              <span className="font-bold text-slate-800 dark:text-slate-100">
                {formatDate(survey?.plannedDeparture)} – {formatDate(survey?.plannedReturn)}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
              <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase font-semibold">
                Wilayah &amp; Lokasi Survei
              </span>
              <span className="font-bold text-slate-800 dark:text-slate-100">
                {[survey?.district, survey?.city, survey?.province].filter(Boolean).join(', ') ||
                  survey?.locationName}
              </span>
            </div>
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

        {/* Panel Validasi Transaksional Otomatis */}
        <section
          className={`rounded-2xl border p-5 shadow-xs ${
            checks?.mainItemsOk && checks?.supportStockOk
              ? 'border-emerald-500 dark:border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-500/10'
              : 'border-rose-300 dark:border-rose-500/40 bg-rose-50/40 dark:bg-rose-500/10'
          }`}
          data-purpose="automated-validation-card"
        >
          <div className="flex items-center justify-between pb-3 border-b border-emerald-200/70 dark:border-emerald-500/25">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                ✓
              </div>
              <div>
                <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                  Hasil Pengecekan Sistem Otomatis (Anti-Bentrok &amp; Stok Gudang)
                </h3>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-300/90">
                  Validasi ketersediaan alat utama, stok set alat pendukung, dan kelulusan uji pra-survei.
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-300 dark:border-emerald-500/40">
              {checks?.mainItemsOk && checks?.supportStockOk
                ? 'AUTO-CHECK PASS'
                : 'PERLU PERHATIAN'}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-emerald-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                Cek Ketersediaan &amp; Bentrok Alat Utama
              </span>
              <div className="mt-2">
                {checks?.mainItemsOk ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                    ✓ Aman — Seluruh alat TERSEDIA &amp; BAIK
                  </span>
                ) : (
                  <div className="space-y-1">
                    {checks?.mainConflicts.map((c, idx) => (
                      <div
                        key={idx}
                        className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-500/30"
                      >
                        ✕ {c.equipmentCode}: {c.reason}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-emerald-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                Cek Kecukupan Stok Paket Pendukung (Set)
              </span>
              <div className="mt-2">
                {checks?.supportStockOk ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
                    ✓ Mencukupi — Stok Set tersedia memadai
                  </span>
                ) : (
                  <div className="space-y-1">
                    {checks?.supportShortages.map((s, idx) => (
                      <div
                        key={idx}
                        className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-500/30"
                      >
                        ✕ {s.name}: Diminta {s.qtyBrought}, Tersedia {s.availableQty}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-emerald-200 dark:border-slate-700 shadow-xs">
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                Hasil Uji Pra-Survei &amp; 2 Surat Wajib
              </span>
              <div className="mt-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                    checks?.preTestAllPassed && checks?.bothDocsUploaded
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                      : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                  }`}
                >
                  {checks?.preTestAllPassed ? '✓ Alat 100% Lolos/Siap' : '! Alat Belum Lengkap'} •{' '}
                  {checks?.bothDocsUploaded ? '2 Surat Wajib Ada' : 'Surat Wajib Belum Ada'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Panel 1: Pemeriksaan & Verifikasi 4 Dokumen Surat */}
        <section
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm"
          data-purpose="document-verification-panel"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Panel 1: Pemeriksaan Dokumen Surat (2 Wajib + 2 Opsional)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Cukup <strong>2 surat WAJIB</strong> (Slot 1 &amp; 2) yang harus dicentang{' '}
                <code className="font-mono">isVerified = true</code> agar tombol Setujui
                Keberangkatan aktif. Surat opsional dapat diverifikasi apabila diunggah.
              </p>
            </div>
            <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-1 rounded-full font-semibold border border-slate-200 dark:border-slate-700">
              {(survey?.documents || []).filter((d) => d.isUploaded).length} / 4 Terunggah
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {DOC_META.map((meta) => {
              const doc = survey?.documents?.find((d) => d.docType === meta.docType);
              const isUploaded = Boolean(doc?.isUploaded && doc?.fileUrl);
              const isVerified = docVerifyMap[meta.docType];
              const notes = docNotesMap[meta.docType] || '';

              return (
                <div
                  key={meta.docType}
                  className={`p-4 rounded-xl border flex flex-col justify-between space-y-4 ${
                    meta.required
                      ? 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/80'
                      : 'bg-slate-50/30 dark:bg-slate-800/30 border-dashed border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                              meta.required
                                ? 'text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/15 border-rose-200 dark:border-rose-500/30'
                                : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {meta.required ? 'WAJIB' : 'OPSIONAL'}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {meta.docType}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1.5">
                          {meta.title}
                        </h4>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 font-medium mt-0.5">
                          No. Dok:{' '}
                          <span className="font-mono text-slate-800 dark:text-slate-200">
                            {doc?.documentNumber || '-'}
                          </span>
                        </p>
                      </div>
                      {isUploaded && doc?.fileUrl ? (
                        <a
                          href={doc.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold shadow-xs transition shrink-0"
                        >
                          Lihat Berkas
                        </a>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 italic shrink-0">
                          Belum diunggah
                        </span>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
                      <label
                        className={`flex items-center gap-2 ${
                          isUploaded ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={!isUploaded}
                          checked={isVerified}
                          onChange={(e) =>
                            handleToggleDocumentVerify(meta.docType, e.target.checked, notes)
                          }
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300 dark:border-slate-600 dark:bg-slate-800"
                        />
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          Tandai Terverifikasi
                        </span>
                      </label>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          isVerified
                            ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30'
                            : isUploaded
                            ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {isVerified
                          ? 'Terverifikasi'
                          : isUploaded
                          ? 'Belum Diverifikasi'
                          : 'Kosong'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                      Catatan Admin (Opsional):
                    </label>
                    <input
                      type="text"
                      disabled={!isUploaded}
                      value={notes}
                      onChange={(e) =>
                        setDocNotesMap((prev) => ({
                          ...prev,
                          [meta.docType]: e.target.value,
                        }))
                      }
                      onBlur={() => {
                        if (isUploaded) {
                          handleToggleDocumentVerify(meta.docType, isVerified, notes);
                        }
                      }}
                      placeholder={
                        isUploaded ? 'Catatan verifikasi Admin...' : 'Belum ada file diunggah'
                      }
                      className="w-full text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-100 dark:disabled:bg-slate-800/40 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Panel 2: Fokus Pemeriksaan Alat Utama Ber-BMN */}
        <section
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-6"
          data-purpose="manifest-panel"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Panel 2: Pemeriksaan Peralatan — Fokus Aset Alat Utama Ber-Nomor BMN
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Fokus verifikasi Admin pada aset Alat Utama yang memiliki Nomor BMN resmi (
                <strong>{bmnMainItems.length} unit ber-BMN</strong> dari total {mainItems.length}{' '}
                unit utama).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                {bmnMainItems.length} Unit Ber-BMN
              </span>
              {nonBmnMainItems.length > 0 && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {nonBmnMainItems.length} Unit Non-BMN
                </span>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-[10px] uppercase font-semibold tracking-wider">
                    <th className="py-2.5 px-3">Nomor BMN (Fokus Aset)</th>
                    <th className="py-2.5 px-3">Kode Unit</th>
                    <th className="py-2.5 px-3">Nama Instrumen &amp; Matra</th>
                    <th className="py-2.5 px-3">Tgl &amp; Catatan Uji Fungsi</th>
                    <th className="py-2.5 px-3 text-center">Status Uji</th>
                    <th className="py-2.5 px-3 text-right">Status Master</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {[...bmnMainItems, ...nonBmnMainItems].map((item) => {
                    const hasBmn = Boolean(item.mainUnit.bmnNumber);
                    return (
                      <tr
                        key={item.id}
                        className={
                          hasBmn
                            ? 'bg-indigo-50/20 dark:bg-indigo-500/5 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10 transition'
                            : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/50 transition'
                        }
                      >
                        <td className="py-3 px-3">
                          {hasBmn ? (
                            <span className="inline-flex items-center gap-1.5 font-mono font-bold text-indigo-800 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-500/30">
                              BMN: {item.mainUnit.bmnNumber}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">
                              Non-BMN
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-slate-800 dark:text-slate-100">
                          {item.mainUnit.equipmentCode}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {item.mainUnit.name}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {item.mainUnit.division} • Matra {item.mainUnit.matra}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[11px] text-slate-600 dark:text-slate-300">
                          <div className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                            Tgl Uji: {formatDate(item.testedAt)}
                          </div>
                          <div>{item.preTestNotes || '-'}</div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/30">
                            {item.preTestStatus}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-500/20 px-2 py-0.5 rounded">
                            {item.mainUnit.availability} ({item.mainUnit.condition})
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Ringkasan Paket Alat Pendukung */}
          {(survey?.supportItems?.length || 0) > 0 && (
            <div className="space-y-2 pt-2">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                Paket Alat Pendukung ({survey?.supportItems?.length || 0} Paket Set — Tanpa BMN)
              </h4>
              <div className="flex flex-wrap gap-2">
                {(survey?.supportItems || []).map((item) => (
                  <div
                    key={item.id}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs flex items-center gap-2"
                  >
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {item.supportCatalog.name}
                    </span>
                    <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                      {item.qtyBrought} {item.supportCatalog.unit || 'Set'}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      (Tersedia: {item.supportCatalog.availableQty})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Panel 3: Keputusan Akhir Verifikasi Keberangkatan */}
        <section
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5"
          data-purpose="admin-action-panel"
        >
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Panel 3: Keputusan Akhir Verifikasi Keberangkatan
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Persetujuan akan mengubah Alat Utama ke DIPINJAM, memotong stok Set Alat Pendukung,
              dan mengubah status tiket ke ON_SURVEY secara atomik.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                className="block text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider"
                htmlFor="revisionNotes"
              >
                Catatan Verifikasi / Alasan Revisi{' '}
                <span className="text-rose-600 dark:text-rose-400 font-normal">
                  (Wajib diisi jika dikembalikan untuk revisi)
                </span>
              </label>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Tercatat dalam Riwayat Audit
              </span>
            </div>
            <textarea
              id="revisionNotes"
              rows={3}
              disabled={!isWaitingVerify}
              value={revisionNotes}
              onChange={(e) => setRevisionNotes(e.target.value)}
              placeholder="Masukkan instruksi revisi spesifik jika berkas belum sah, atau catatan keberangkatan bila disetujui..."
              className="w-full text-xs text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl p-3 focus:ring-1 focus:ring-indigo-500 leading-relaxed transition disabled:opacity-60 placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>

          {isWaitingVerify && !mandatoryVerified && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-300 font-medium">
              Centang verifikasi pada <strong>2 surat WAJIB</strong> (Surat Persetujuan Unit &amp;
              Surat Izin Keluar Barang BMN) di Panel 1 untuk mengaktifkan tombol Setujui
              Keberangkatan.
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <Link
              to={`/surveys/${surveyCode}/print-checklist`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
            >
              <span>Unduh / Cetak Draf Manifes Ceklis (A4)</span>
            </Link>

            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                disabled={processing || !isWaitingVerify}
                onClick={handleRejectForRevision}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-300 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-rose-300 dark:border-rose-500/40 rounded-xl transition shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Kembalikan untuk Revisi</span>
              </button>

              <button
                type="button"
                disabled={processing || !canSubmitApproval}
                onClick={handleApproveDeparture}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition shadow-sm disabled:bg-slate-300 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 disabled:cursor-not-allowed"
              >
                <span>
                  {processing
                    ? 'Memproses Persetujuan...'
                    : !isWaitingVerify
                    ? `Tiket Berstatus ${survey?.status || '-'}`
                    : 'Setujui Keberangkatan Survei'}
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
