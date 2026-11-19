import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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
      className={`min-h-screen flex flex-col bg-[#F8FAFC] text-slate-800 antialiased transition-all duration-300 ease-in-out ${
        isSidebarOpen ? 'lg:pl-64' : 'lg:pl-0'
      } print:pl-0`}
    >
      <NavbarCanto />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-6 space-y-6">
        {/* Header Card */}
        <section className="bg-white border border-[#ECEEF2] rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Link to="/" className="hover:text-indigo-600 font-semibold">
                Beranda Survei
              </Link>
              <span>›</span>
              <span>Layar 9 — Bukti Verifikasi Keberangkatan</span>
              <span>›</span>
              <span className="font-mono font-bold text-indigo-700">{surveyCode}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              STATUS TIKET: {survey?.status || 'ON_SURVEY'} (Sedang Survei di Lapangan)
            </span>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {survey?.title || 'Kalibrasi & Interkomparasi Sensor AWS Stasiun Kemayoran'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Lokasi: <strong className="text-slate-800">{survey?.locationName}</strong> •
                Koordinat: ({survey?.latitude}, {survey?.longitude})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                to={`/surveys/${surveyCode}/print-checklist`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[#ECEEF2] text-xs font-bold shadow-xs transition"
              >
                <span>🖨️ Cetak Ceklis A4</span>
              </Link>
              {!isAdminPortal && (
                <Link
                  to={`/portal/user/surveys/${surveyCode}/return-checklist`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition"
                >
                  <span>📦 Menuju Ceklis Pengembalian Alat →</span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Bukti Verifikasi Admin Banner */}
        <section className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-base shrink-0">
              ✓
            </div>
            <div className="space-y-1.5 flex-1">
              <h2 className="text-sm font-bold text-emerald-950">
                Keberangkatan Telah Diverifikasi &amp; Disetujui oleh Admin (Transaksi Atomik
                Sukses)
              </h2>
              <p className="text-xs text-emerald-800 leading-relaxed">
                Diverifikasi oleh{' '}
                <strong>
                  {survey?.verifiedByAdmin?.name || 'Ahmad Rizky Ramadhan (ADMIN)'}
                </strong>{' '}
                pada <strong>{formatDate(survey?.verifiedAt)}</strong>. Seluruh Alat Utama telah
                diubah menjadi <code className="font-mono font-bold">DIPINJAM</code> dan kuota stok
                Alat Pendukung di gudang telah dipotong secara atomik.
              </p>
            </div>
          </div>
        </section>

        {/* Tautan Unduh 2 Surat Resmi */}
        <section className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Dokumen Surat Izin Terverifikasi (2 Berkas Resmi)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-[#ECEEF2] flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  ✓ Terverifikasi Admin (isVerified: true)
                </span>
                <h4 className="text-xs font-bold text-slate-900 mt-1.5">
                  1. Surat Persetujuan Unit (APPROVAL_LETTER)
                </h4>
                <p className="text-[11px] font-mono text-slate-500">
                  No: {approvalDoc?.documentNumber || 'SP-UNIT/BMKG/II/2026/014'}
                </p>
              </div>
              {approvalDoc?.fileUrl && (
                <a
                  href={approvalDoc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold transition shrink-0"
                >
                  Unduh Surat
                </a>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-[#ECEEF2] flex items-center justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  ✓ Terverifikasi Admin (isVerified: true)
                </span>
                <h4 className="text-xs font-bold text-slate-900 mt-1.5">
                  2. Surat Izin Keluar Barang BMN / Surat Jalan (BMN_EXIT_PERMIT)
                </h4>
                <p className="text-[11px] font-mono text-slate-500">
                  No: {bmnDoc?.documentNumber || 'SIK-BMN/BMKG/2026/091'}
                </p>
              </div>
              {bmnDoc?.fileUrl && (
                <a
                  href={bmnDoc.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  download
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold transition shrink-0"
                >
                  Unduh Surat
                </a>
              )}
            </div>
          </div>
        </section>

        {/* Ringkasan Manifes Alat yang Dibawa */}
        <section className="bg-white border border-[#ECEEF2] rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Manifes Peralatan yang Sedang Dibawa ke Lapangan
            </h3>
            <span className="text-xs text-slate-500">
              Jadwal Rencana: {formatDate(survey?.plannedDeparture)} s/d{' '}
              {formatDate(survey?.plannedReturn)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-[#ECEEF2] space-y-2">
              <h4 className="text-xs font-bold text-indigo-700 uppercase">
                Alat Utama (Status: DIPINJAM)
              </h4>
              {(survey?.mainItems || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-slate-900">
                      {item.mainUnit.equipmentCode}
                    </span>{' '}
                    — {item.mainUnit.name}
                  </div>
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                    {item.mainUnit.availability}
                  </span>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-[#ECEEF2] space-y-2">
              <h4 className="text-xs font-bold text-emerald-700 uppercase">
                Alat Pendukung (Stok Gudang Terpotong)
              </h4>
              {(survey?.supportItems || []).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0 text-xs"
                >
                  <div>{item.supportCatalog.name}</div>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">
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
