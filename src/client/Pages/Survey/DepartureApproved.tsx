import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { PackageCheck, Printer } from 'lucide-react';
import { Link } from '../../portal/portalRouter';
import { usePortal } from '../../context/PortalContext';
import { useSidebar } from '../../context/SidebarContext';
import NavbarCanto from '../../components/NavbarCanto';
import { Survey } from '../../types/domain';

export const DepartureApproved: React.FC = () => {
  const { surveyCode = 'SRV-2026-001' } = useParams<{ surveyCode: string }>();
  const { isSidebarOpen } = useSidebar();
  const { isAdminPortal } = usePortal();
  const [survey, setSurvey] = useState<Survey | null>(null);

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

  const approvalDoc = survey?.documents?.find((d) => d.docType === 'APPROVAL_LETTER');
  const bmnDoc = survey?.documents?.find((d) => d.docType === 'BMN_EXIT_PERMIT');

  const formatDate = (iso?: string | null) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased transition-[padding] duration-200 ease-out ${
        isSidebarOpen ? 'lg:pl-60' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Header Card */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-400 font-semibold">
                Beranda Survei
              </Link>
              <span>›</span>
              <span>Bukti Verifikasi Keberangkatan</span>
              <span>›</span>
              <span className="font-mono font-bold text-indigo-700 dark:text-indigo-300">
                {surveyCode}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {survey?.status || 'ON_SURVEY'} · Sedang Survei di Lapangan
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                {survey?.title || '-'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Lokasi:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {survey?.locationName}
                </strong>{' '}
                • Koordinat: ({survey?.latitude}, {survey?.longitude})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to={`/surveys/${surveyCode}/print-checklist`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold shadow-xs transition-colors"
              >
                <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Cetak Ceklis A4</span>
              </Link>
              {!isAdminPortal && (
                <Link
                  to={`/portal/user/surveys/${surveyCode}/return-checklist`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <PackageCheck className="w-3.5 h-3.5" />
                  <span>Ceklis Pengembalian Alat →</span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Bukti Verifikasi Admin Banner */}
        <section className="bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 rounded-2xl p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-base shrink-0">
              ✓
            </div>
            <div className="space-y-1.5 flex-1">
              <h2 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                Keberangkatan Telah Diverifikasi &amp; Disetujui oleh Admin (Transaksi Atomik
                Sukses)
              </h2>
              <p className="text-xs text-emerald-800 dark:text-emerald-300/90 leading-relaxed">
                Diverifikasi oleh{' '}
                <strong>
                  {survey?.verifiedByAdmin?.name || '-'}
                </strong>{' '}
                pada <strong>{formatDate(survey?.verifiedAt)}</strong>. Seluruh Alat Utama telah
                diubah menjadi <code className="font-mono font-bold">DIPINJAM</code> dan kuota stok
                Alat Pendukung di gudang telah dipotong secara atomik.
              </p>
            </div>
          </div>
        </section>

        {/* Tautan Unduh 2 Surat Resmi */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Dokumen Surat Izin Terverifikasi (2 Berkas Resmi)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/30">
                  ✓ Terverifikasi Admin (isVerified: true)
                </span>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1.5">
                  1. Surat Persetujuan Unit Kerja
                </h4>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  No: {approvalDoc?.documentNumber || '-'}
                </p>
              </div>
              {approvalDoc?.fileUrl && (
                <a
                  href={approvalDoc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-bold transition shrink-0"
                >
                  Unduh Surat
                </a>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-500/30">
                  ✓ Terverifikasi Admin (isVerified: true)
                </span>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1.5">
                  2. Surat Izin Keluar BMN
                </h4>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  No: {bmnDoc?.documentNumber || '-'}
                </p>
              </div>
              {bmnDoc?.fileUrl && (
                <a
                  href={bmnDoc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-bold transition shrink-0"
                >
                  Unduh Surat
                </a>
              )}
            </div>
          </div>

          {(['REQUEST_LETTER', 'PKS_DOCUMENT'] as const).map((dt) => {
            const optDoc = survey?.documents?.find((d) => d.docType === dt);
            return (
              <div
                key={dt}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-between gap-3"
              >
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                    Opsional
                  </span>
                  <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 mt-1.5">
                    {dt === 'REQUEST_LETTER' ? '3. Surat Permintaan Eksternal' : '4. Perjanjian Kerja Sama (PKS)'}
                  </h4>
                  <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {optDoc?.isUploaded ? `No: ${optDoc.documentNumber || '-'}` : 'Tidak dilampirkan'}
                  </p>
                </div>
                {optDoc?.fileUrl && (
                  <a
                    href={optDoc.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 text-xs font-bold transition shrink-0"
                  >
                    Unduh Surat
                  </a>
                )}
              </div>
            );
          })}
        </section>

        {/* Ringkasan Manifes Alat yang Dibawa */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Manifes Peralatan yang Sedang Dibawa ke Lapangan
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Jadwal Rencana: {formatDate(survey?.plannedDeparture)} s/d{' '}
              {formatDate(survey?.plannedReturn)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 space-y-2">
              <h4 className="text-xs font-bold text-indigo-700 dark:text-indigo-300 uppercase">
                Alat Utama (Status: DIPINJAM)
              </h4>
              {(survey?.mainItems || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/70 last:border-0 text-xs"
                >
                  <div className="text-slate-700 dark:text-slate-300">
                    <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                      {item.mainUnit.equipmentCode}
                    </span>{' '}
                    — {item.mainUnit.name}
                  </div>
                  <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold text-[10px]">
                    {item.mainUnit.availability}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/40 space-y-2">
              <h4 className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase">
                Alat Pendukung (Stok Gudang Terpotong)
              </h4>
              {(survey?.supportItems || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-700/70 last:border-0 text-xs"
                >
                  <div className="text-slate-700 dark:text-slate-300">
                    {item.supportCatalog.name}
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                    Dibawa: {item.qtyBrought} {item.supportCatalog.unit}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default DepartureApproved;
